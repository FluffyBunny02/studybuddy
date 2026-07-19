import { NextResponse } from "next/server";
import { buildQuizQuestionsFromGuide, parseAIJSON } from "@/lib/ai-processing";

export type QuestionType = "multiple_choice" | "true_false" | "identification" | "matching";

export interface QuizQuestion {
  id: number;
  type: QuestionType;
  question: string;
  options?: string[];       // multiple_choice / true_false
  correct: number | string; // index for MC/TF, answer string for identification
  pairs?: { left: string; right: string }[]; // matching
  explanation: string;
}

export async function POST(request: Request) {
  try {
    const { name, subject, concepts, definitions } = await request.json();

    const openrouterKey = process.env.OPENROUTER_API_KEY;
    const openrouterModel = process.env.OPENROUTER_MODEL || "google/gemini-2.5-flash";
    const apiKey = process.env.GEMINI_API_KEY;

    const prompt = `
You are an academic quiz master. Generate a comprehensive quiz based on this study material:
Document Name: ${name}
Subject: ${subject}
Key Concepts: ${JSON.stringify(concepts?.slice(0, 4) ?? [])}
Definitions: ${JSON.stringify(definitions?.slice(0, 4) ?? [])}

Generate exactly 8 quiz questions as a valid JSON array. Include ALL four types:
- 2x multiple_choice: 4 options, correct is the 0-based index of the right option
- 2x true_false: options ["True","False"], correct is 0 (True) or 1 (False)
- 2x identification: short answer (1-4 words), correct is the answer string
- 2x matching: pairs array with left/right strings, correct is "matched"

Return ONLY a JSON object like:
{
  "questions": [
    {
      "id": 1,
      "type": "multiple_choice",
      "question": "...",
      "options": ["A","B","C","D"],
      "correct": 2,
      "explanation": "..."
    },
    {
      "id": 2,
      "type": "true_false",
      "question": "...",
      "options": ["True","False"],
      "correct": 0,
      "explanation": "..."
    },
    {
      "id": 3,
      "type": "identification",
      "question": "What is the term for ...?",
      "correct": "Term Answer",
      "explanation": "..."
    },
    {
      "id": 4,
      "type": "matching",
      "question": "Match the following terms to their descriptions.",
      "pairs": [
        {"left": "Term A", "right": "Description A"},
        {"left": "Term B", "right": "Description B"},
        {"left": "Term C", "right": "Description C"}
      ],
      "correct": "matched",
      "explanation": "Match each term to its correct definition."
    }
  ]
}`;

    // Prioritize OpenRouter if key is available
    if (openrouterKey && !openrouterKey.startsWith("sk-or-placeholder")) {
      try {
        console.info(`Using OpenRouter API with model ${openrouterModel} for quiz generation.`);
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
          console.warn("OpenRouter API request failed. Falling back to local quiz pipeline.", errText);
          return NextResponse.json({ questions: buildQuizQuestionsFromGuide(subject, concepts, definitions) });
        }

        const data = await response.json();
        const responseText = data.choices?.[0]?.message?.content;
        if (!responseText) {
          console.warn("Invalid response structure from OpenRouter. Using local quiz pipeline.");
          return NextResponse.json({ questions: buildQuizQuestionsFromGuide(subject, concepts, definitions) });
        }

        const parsed = parseAIJSON(responseText);
        return NextResponse.json({ questions: parsed.questions ?? buildQuizQuestionsFromGuide(subject, concepts, definitions) });
      } catch (error) {
        console.warn("OpenRouter quiz generation failed. Using local quiz pipeline.", error);
        return NextResponse.json({ questions: buildQuizQuestionsFromGuide(subject, concepts, definitions) });
      }
    }

    if (!apiKey || apiKey.startsWith("AQ.placeholder")) {
      return NextResponse.json({ questions: buildQuizQuestionsFromGuide(subject, concepts, definitions) });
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
      return NextResponse.json({ questions: buildQuizQuestionsFromGuide(subject, concepts, definitions) });
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      return NextResponse.json({ questions: buildQuizQuestionsFromGuide(subject, concepts, definitions) });
    }

    try {
      const parsed = parseAIJSON(text);
      return NextResponse.json({ questions: parsed.questions ?? buildQuizQuestionsFromGuide(subject, concepts, definitions) });
    } catch (err) {
      console.warn("Quiz response could not be parsed. Using local guide-based fallback.", err);
      return NextResponse.json({ questions: buildQuizQuestionsFromGuide(subject, concepts, definitions) });
    }
  } catch (err) {
    console.error("Quiz generation error:", err);
    return NextResponse.json({ questions: buildQuizQuestionsFromGuide("General Studies", [], []) });
  }
}
