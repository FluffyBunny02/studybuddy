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

if (!openrouterKey || openrouterKey.startsWith("sk-or-placeholder")) {
  console.log("❌ ERROR: OpenRouter API key is missing or set to placeholder!");
  process.exit(1);
}

const candidateModels = [
  "meta-llama/llama-3.2-3b-instruct:free",
  "meta-llama/llama-3.3-70b-instruct:free",
  "google/gemma-4-31b-it:free",
  "google/gemma-4-26b-a4b-it:free",
  "qwen/qwen3-coder:free",
  "tencent/hy3:free",
  "nousresearch/hermes-3-llama-3.1-405b:free"
];

async function findWorkingModel() {
  for (const model of candidateModels) {
    console.log(`Testing model: ${model}...`);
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
          model: model,
          messages: [{ role: "user", content: "Respond with the single word: SUCCESS" }]
        })
      });

      if (response.ok) {
        const data = await response.json();
        const txt = data.choices?.[0]?.message?.content;
        if (txt?.trim().toLowerCase().includes("success")) {
          console.log(`\n✅ WORKING MODEL FOUND: ${model}`);
          console.log(`Please set: OPENROUTER_MODEL=${model} in your .env.local`);
          return;
        }
      } else {
        const errText = await response.text();
        console.log(`❌ Failed (${response.status}): ${errText.substring(0, 100)}...`);
      }
    } catch (err) {
      console.log(`❌ Error connecting: ${err.message}`);
    }
    // Small sleep
    await new Promise(r => setTimeout(r, 1000));
  }
  console.log("\n❌ No active working free model found. They might all be rate-limited upstream or require credits.");
}

findWorkingModel();
