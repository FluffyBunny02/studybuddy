async function listFreeModels() {
  try {
    const response = await fetch("https://openrouter.ai/api/v1/models");
    if (!response.ok) {
      console.log("Failed to fetch models list");
      return;
    }
    const data = await response.json();
    const freeModels = data.data
      .filter((model) => model.id.endsWith(":free") || (model.pricing && parseFloat(model.pricing.prompt) === 0 && parseFloat(model.pricing.completion) === 0))
      .map((model) => model.id);
    console.log("Current Free Models on OpenRouter:");
    console.log(JSON.stringify(freeModels, null, 2));
  } catch (err) {
    console.error(err);
  }
}
listFreeModels();
