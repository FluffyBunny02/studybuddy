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

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey || apiKey.startsWith("AQ.placeholder")) {
  console.log("❌ ERROR: Gemini API key is missing or is set to a placeholder in .env.local!");
  process.exit(1);
}

console.log(`Checking key: ${apiKey.substring(0, 6)}...${apiKey.substring(apiKey.length - 4)}`);

async function testGemini() {
  const apiURL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
  try {
    const response = await fetch(apiURL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: "Respond with the single word: SUCCESS" }] }]
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.log("❌ API REQUEST FAILED!");
      console.log(`HTTP Status: ${response.status}`);
      console.log("Error Details:", errText);
      return;
    }

    const data = await response.json();
    const txt = data.candidates?.[0]?.content?.parts?.[0]?.text;
    console.log("✨ Response:", txt?.trim());
    if (txt?.trim().includes("SUCCESS")) {
      console.log("✅ SUCCESS: The Gemini AI integration is fully functional and ready!");
    } else {
      console.log("⚠️ WARNING: API succeeded but response structure or content was unexpected.");
    }
  } catch (err) {
    console.error("❌ CONNECTIVITY ERROR:", err);
  }
}

testGemini();
