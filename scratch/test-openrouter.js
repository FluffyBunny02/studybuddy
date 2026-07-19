const fs = require("fs");
const path = require("path");

// Load .env.local manually
const envPath = path.resolve(__dirname, "../.env.local");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf8");
  envContent.split("\n").forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return;
    const parts = trimmed.split("=");
    if (parts.length >= 2) {
      const key = parts[0].trim();
      const val = parts.slice(1).join("=").trim().replace(/^['"]|['"]$/g, "");
      process.env[key] = val;
    }
  });
}

const openrouterKey = process.env.OPENROUTER_API_KEY;
const openrouterModel = process.env.OPENROUTER_MODEL || "google/gemini-2.5-flash";

if (!openrouterKey || openrouterKey.startsWith("sk-or-placeholder")) {
  console.log("❌ ERROR: OpenRouter API key is missing or set to placeholder in .env.local!");
  process.exit(1);
}

console.log(`Checking key: ${openrouterKey.substring(0, 10)}...`);
console.log(`Using Model: ${openrouterModel}`);

async function testOpenRouter() {
  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${openrouterKey}`,
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "StudyBuddy Test"
      },
      body: JSON.stringify({
        model: openrouterModel,
        messages: [{ role: "user", content: "Respond with the single word: SUCCESS" }]
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.log("❌ OPENROUTER REQUEST FAILED!");
      console.log(`HTTP Status: ${response.status}`);
      console.log("Error Details:", errText);
      return;
    }

    const data = await response.json();
    const txt = data.choices?.[0]?.message?.content;
    console.log("✨ Response:", txt?.trim());
    if (txt?.trim().toLowerCase().includes("success")) {
      console.log("✅ SUCCESS: The OpenRouter integration is working correctly!");
    } else {
      console.log("⚠️ WARNING: Request succeeded but response content was unexpected.");
    }
  } catch (err) {
    console.error("❌ CONNECTIVITY ERROR:", err);
  }
}

testOpenRouter();
