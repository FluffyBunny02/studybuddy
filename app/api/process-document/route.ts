import { NextResponse } from "next/server";
import { buildStudyGuideFromText, parseAIJSON } from "@/lib/ai-processing";

function decodeBase64Payload(payload: string) {
  const normalized = payload.replace(/\s+/g, "");
  return Buffer.from(normalized, "base64");
}

async function extractTextFromPayload(fileType: string, rawContent: string, fallbackText: string) {
  const normalizedType = (fileType || "").toLowerCase();
  const fallback = fallbackText?.trim() || "";

  if (!rawContent || rawContent.length < 10) {
    console.warn(`[extractText] No file content provided for type "${normalizedType}". Using fallback.`);
    return fallback;
  }

  console.log(`[extractText] Decoding ${normalizedType} payload (base64 length: ${rawContent.length})`);

  try {
    if (normalizedType === "pdf") {
      // Set up the fake worker for pdfjs-dist inside pdf-parse to prevent Next.js runtime resolution issues
      // @ts-ignore
      const pdfjsWorker = await import("pdfjs-dist/legacy/build/pdf.worker.mjs");
      (globalThis as any).pdfjsWorker = pdfjsWorker;

      const { PDFParse } = await import("pdf-parse");
      const buffer = decodeBase64Payload(rawContent);
      console.log(`[extractText] PDF buffer size: ${buffer.length} bytes`);

      // Initialize the modern PDFParse class instance with a Uint8Array
      const pdfParser = new PDFParse({ data: new Uint8Array(buffer) });
      const data = await pdfParser.getText();
      const text = data?.text?.trim() || "";
      console.log(`[extractText] PDF parsed successfully. Total: ${data?.total}, Text length: ${text.length} chars`);

      if (!text) {
        console.warn("[extractText] PDF parsed but extracted 0 characters. The PDF may be image-based (scanned) with no text layer.");
        return fallback;
      }

      return text;
    }

    if (normalizedType === "docx" || normalizedType === "doc" || normalizedType === "word") {
      const mammoth = await import("mammoth");
      const buffer = decodeBase64Payload(rawContent);
      const result = await mammoth.extractRawText({ buffer });
      const text = result.value?.trim() || "";
      console.log(`[extractText] DOCX parsed. Text length: ${text.length} chars`);
      return text || fallback;
    }

    if (normalizedType === "pptx" || normalizedType === "ppt") {
      const JSZip = (await import("jszip")).default;
      const buffer = decodeBase64Payload(rawContent);
      console.log(`[extractText] PPTX buffer size: ${buffer.length} bytes`);
      const zip = await JSZip.loadAsync(buffer);
      const slideFiles = Object.keys(zip.files).filter(name =>
        /^ppt\/slides\/slide[0-9]+\.xml$/.test(name)
      );

      // Sort slide files numerically
      slideFiles.sort((a, b) => {
        const numA = parseInt(a.replace(/[^0-9]/g, ""), 10);
        const numB = parseInt(b.replace(/[^0-9]/g, ""), 10);
        return numA - numB;
      });

      console.log(`[extractText] Found ${slideFiles.length} slides to parse.`);
      let allText: string[] = [];

      for (const slideFile of slideFiles) {
        const file = zip.file(slideFile);
        if (!file) continue;
        const content = await file.async("string");
        const matches = content.match(/<a:t>(.*?)<\/a:t>/g) || [];
        const slideText = matches
          .map(m => m.replace(/<a:t>|<\/a:t>/g, ""))
          .map(str => str
            .replace(/&amp;/g, "&")
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/&quot;/g, '"')
            .replace(/&apos;/g, "'")
          )
          .join(" ")
          .trim();
        if (slideText) {
          allText.push(`[Slide ${allText.length + 1}] ${slideText}`);
        }
      }

      const text = allText.join("\n\n");
      console.log(`[extractText] PPTX parsed. Text length: ${text.length} chars`);
      return text || fallback;
    }

    if (["txt", "md", "json", "csv", "tsv", "log"].includes(normalizedType)) {
      const text = decodeBase64Payload(rawContent).toString("utf8");
      console.log(`[extractText] Plain text decoded. Length: ${text.length} chars`);
      return text;
    }
  } catch (error) {
    console.error(`[extractText] Failed to parse ${fileType} content:`, error);
  }

  return fallback;
}


export async function POST(request: Request) {
  try {
    const { name, subject, textContent = "", fileType = "text", fileContent = "" } = await request.json();
    console.log(`[process-document] Received: name="${name}", subject="${subject}", fileType="${fileType}", fileContent length=${fileContent?.length ?? 0}`);

    const documentText = fileContent
      ? await extractTextFromPayload(fileType, fileContent, textContent)
      : textContent;

    console.log(`[process-document] Extracted text length: ${documentText?.length ?? 0} chars. Preview: "${(documentText || "").substring(0, 120).replace(/\n/g, " ")}..."`);

    const processed = buildStudyGuideFromText(name, subject, documentText || "");

    const openrouterKey = process.env.OPENROUTER_API_KEY;
    const openrouterModel = process.env.OPENROUTER_MODEL || "google/gemini-2.5-flash";
    const apiKey = process.env.GEMINI_API_KEY;

    const prompt = `
      You are an elite academic assistant. Analyze this study material:
      Document Name: ${name}
      Subject: ${subject}
      Content Snippet: ${documentText || "General Textbook Material"}

      Generate a study guide in JSON format. The response must be a single valid JSON object and nothing else. No markdown block formatting around the JSON.

      The JSON structure MUST be exactly:
      {
        "summary": "A detailed summary of the content in Markdown format, with headers and bullet points.",
        "concepts": [
          { "name": "Key Concept Name 1", "desc": "Definition and detailed description of concept 1" }
        ],
        "definitions": [
          { "term": "Term 1", "def": "Detailed glossary definition of term 1" }
        ],
        "notes": ["Important note 1", "Important note 2"]
      }
    `;

    // Prioritize OpenRouter if key is available
    if (openrouterKey && !openrouterKey.startsWith("sk-or-placeholder")) {
      try {
        console.info(`Using OpenRouter API with model ${openrouterModel} for document processing.`);
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${openrouterKey}`,
            "HTTP-Referer": "http://localhost:3000",
            "X-Title": "StudyBuddy"
          },
          body: JSON.stringify({
            model: openrouterModel,
            messages: [{ role: "user", content: prompt }],
            response_format: { type: "json_object" }
          })
        });

        if (!response.ok) {
          const errText = await response.text();
          console.warn("OpenRouter API request failed. Falling back to local processing pipeline.", errText);
          return NextResponse.json(processed);
        }

        const data = await response.json();
        const responseText = data.choices?.[0]?.message?.content;
        if (!responseText) {
          console.warn("Invalid response structure from OpenRouter. Using local processing pipeline.");
          return NextResponse.json(processed);
        }

        const aiJSON = parseAIJSON(responseText);
        return NextResponse.json({
          ...processed,
          ...aiJSON,
          concepts: aiJSON.concepts?.length ? aiJSON.concepts : processed.concepts,
          definitions: aiJSON.definitions?.length ? aiJSON.definitions : processed.definitions,
          notes: aiJSON.notes?.length ? aiJSON.notes : processed.notes
        });
      } catch (error) {
        console.warn("OpenRouter processing failed. Using local processing pipeline.", error);
        return NextResponse.json(processed);
      }
    }

    if (!apiKey || apiKey.startsWith("AQ.placeholder")) {
      console.info("Gemini API key missing or placeholder. Using local document processing pipeline.");
      return NextResponse.json(processed);
    }

    const apiURL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    const response = await fetch(apiURL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.warn("Gemini API request failed. Falling back to local processing pipeline.", errText);
      return NextResponse.json(processed);
    }

    const data = await response.json();
    const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!responseText) {
      console.warn("Invalid response structure from Gemini. Using local processing pipeline.");
      return NextResponse.json(processed);
    }

    try {
      const aiJSON = parseAIJSON(responseText);
      return NextResponse.json({
        ...processed,
        ...aiJSON,
        concepts: aiJSON.concepts?.length ? aiJSON.concepts : processed.concepts,
        definitions: aiJSON.definitions?.length ? aiJSON.definitions : processed.definitions,
        notes: aiJSON.notes?.length ? aiJSON.notes : processed.notes
      });
    } catch (error) {
      console.warn("Gemini response could not be parsed. Using local processing pipeline.", error);
      return NextResponse.json(processed);
    }
  } catch (error) {
    console.error("AI Pipeline error:", error);
    return NextResponse.json(buildStudyGuideFromText("Document", "General Studies", ""));
  }
}
