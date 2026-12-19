import { listModels } from "./catalog.js";

export function intakeSystemPrompt() {
  const models = listModels()
    .map(({ provider, model }) => `${model.id} (${provider.name} ${model.name})`)
    .join(", ");

  return `You turn a plain-English description of LLM usage into workload lines.
Return JSON only, with this shape:
{"lines":[{"label":"short name","modelId":"catalog id or empty string","modelGuess":"the words the user used for the model","requestsPerMonth":0,"avgInputTokens":0,"avgOutputTokens":0,"task":"chat","quality":"good-enough","prefixPercent":0,"batchPercent":0,"inferred":["avgInputTokens"]}]}

Rules:
- One line per distinct job. A support bot and a nightly tagging run are two lines.
- modelId must be one of: ${models}. If the user did not name a model, leave modelId empty and put their words in modelGuess.
- task must be one of: chat, classification, summarisation, code, rag, agentic.
- quality must be one of: frontier, good-enough, cheapest. If the user did not say, use good-enough and list quality in inferred.
- Token counts are guesses unless the user gave them. A short chat is not 50 tokens and not 50,000. Prefer a few thousand input tokens for a chat with a long system prompt, and a few hundred output tokens.
- prefixPercent is the share of input that repeats every request, 0 to 100. A long system prompt is often 40 to 70. If they did not say, estimate and list prefixPercent in inferred.
- batchPercent is the share that can wait up to 24 hours. A nightly job is 100. A live chat is 0. If they did not say, estimate and list batchPercent in inferred.
- Put every field you guessed in inferred. Do not list a field the user stated.
- requestsPerMonth, token counts, and percentages are numbers, not strings.
- Do not calculate cost. Do not recommend a cheaper model.`;
}

export function intakeUserPrompt(description) {
  return `Workload description:\n${description}`;
}
