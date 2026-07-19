import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { messages, documentName, subject, summary, concepts, definitions } = await request.json();

    const openrouterKey = process.env.OPENROUTER_API_KEY;
    const openrouterModel = process.env.OPENROUTER_MODEL || "google/gemini-2.5-flash";
    const apiKey = process.env.GEMINI_API_KEY;

    const contextText = `
      You are an expert academic tutor. You are helping a student study a document.
      Document Name: ${documentName}
      Subject: ${subject}
      
      Study Guide Context:
      ---
      Summary:
      ${summary}
      
      Concepts:
      ${JSON.stringify(concepts)}
      
      Definitions:
      ${JSON.stringify(definitions)}
      ---
      
      Please answer the student's question accurately based on the above context. Keep the answer concise and highly educational.
    `;

    const apiMessages = [
      { role: "system", content: contextText },
      ...messages.map((m: any) => ({
        role: m.sender === "user" ? "user" : "assistant",
        content: m.text
      }))
    ];

    // 1. OpenRouter
    if (openrouterKey && !openrouterKey.startsWith("sk-or-placeholder")) {
      try {
        console.info(`Using OpenRouter API with model ${openrouterModel} for workspace chat.`);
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
            messages: apiMessages
          })
        });

        if (response.ok) {
          const data = await response.json();
          const text = data.choices?.[0]?.message?.content;
          if (text) {
            return NextResponse.json({ text });
          }
        }
      } catch (err) {
        console.warn("OpenRouter chat request failed:", err);
      }
    }

    // 2. Direct Gemini fallback
    if (apiKey && !apiKey.startsWith("AQ.placeholder")) {
      try {
        const apiURL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
        const geminiPrompt = `${contextText}\n\nChat History:\n${messages.map((m: any) => `${m.sender === "user" ? "Student" : "Tutor"}: ${m.text}`).join("\n")}\n\nTutor:`;
        
        const response = await fetch(apiURL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: geminiPrompt }] }]
          })
        });

        if (response.ok) {
          const data = await response.json();
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            return NextResponse.json({ text });
          }
        }
      } catch (err) {
        console.warn("Gemini chat request failed:", err);
      }
    }

    // 3. Local fallback response
    const lastMessage = messages[messages.length - 1]?.text || "";
    let localResponse = `I processed your request about "${lastMessage}". Let's review the Key Concepts or glossary Definitions for details.`;
    if (concepts && concepts.length > 0) {
      const matched = concepts.find((c: any) => c.name.toLowerCase().includes(lastMessage.toLowerCase()));
      if (matched) {
        localResponse = `Concept: **${matched.name}**\n\n${matched.desc}`;
      }
    }
    return NextResponse.json({ text: localResponse });
  } catch (err) {
    console.error("Chat error:", err);
    return NextResponse.json({ text: "I'm sorry, I encountered an issue processing your request." });
  }
}
