// Prices are list rates, USD per 1M tokens, read on 2026-12-15.
// Batch and cache fields stay null when the pricing page didn't give a number
// I was willing to copy. Guessing a "usually 50% off" would poison later math.

export const PRICE_CHECKED_ON = "2026-12-15";

export const providers = [
  {
    id: "openai",
    name: "OpenAI",
    pricingUrl: "https://developers.openai.com/api/docs/pricing",
    models: [
      {
        id: "gpt-6.3-astra",
        name: "GPT-6.3 Astra",
        rung: "flagship",
        inputPerM: 8,
        outputPerM: 40,
        cacheReadPerM: 0.4,
        cacheWritePerM: 10,
        batchInputPerM: 4,
        batchOutputPerM: 20,
        cacheStyle: "explicit",
      },
      {
        id: "gpt-6.2-sol",
        name: "GPT-6.2 Sol",
        rung: "mid",
        inputPerM: 2,
        outputPerM: 10,
        cacheReadPerM: 0.1,
        cacheWritePerM: 2.5,
        batchInputPerM: 1,
        batchOutputPerM: 5,
        cacheStyle: "explicit",
      },
      {
        id: "gpt-6-luna",
        name: "GPT-6 Luna",
        rung: "small",
        inputPerM: 0.1,
        outputPerM: 0.5,
        cacheReadPerM: 0.01,
        cacheWritePerM: 0.125,
        batchInputPerM: 0.05,
        batchOutputPerM: 0.25,
        cacheStyle: "explicit",
      },
    ],
  },
  {
    id: "anthropic",
    name: "Anthropic",
    pricingUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    models: [
      {
        id: "claude-fable-5-2",
        name: "Claude Fable 5.2",
        rung: "flagship",
        inputPerM: 8,
        outputPerM: 40,
        // Hit price is 0.025x on this model, not the usual 0.1x. Stored as dollars.
        cacheReadPerM: 0.2,
        cacheWritePerM: 10,
        batchInputPerM: 4,
        batchOutputPerM: 20,
        cacheStyle: "explicit",
      },
      {
        id: "claude-sonnet-5-5",
        name: "Claude Sonnet 5.5",
        rung: "mid",
        inputPerM: 2,
        outputPerM: 10,
        cacheReadPerM: 0.1,
        cacheWritePerM: 2.5,
        batchInputPerM: 1,
        batchOutputPerM: 5,
        cacheStyle: "explicit",
      },
      {
        id: "claude-haiku-5-5",
        name: "Claude Haiku 5.5",
        rung: "small",
        inputPerM: 0.1,
        outputPerM: 0.5,
        cacheReadPerM: 0.01,
        cacheWritePerM: 0.125,
        batchInputPerM: 0.05,
        batchOutputPerM: 0.25,
        cacheStyle: "explicit",
        // The cheap Haiku rate stops at 100k prompt tokens.
        longPrompt: {
          above: 100_000,
          inputPerM: 0.5,
          outputPerM: 2.5,
          cacheReadPerM: 0.05,
        },
      },
    ],
  },
  {
    id: "google",
    name: "Google",
    pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    models: [
      {
        id: "gemini-4-carbon",
        name: "Gemini 4 Carbon",
        rung: "flagship",
        inputPerM: 4,
        outputPerM: 20,
        cacheReadPerM: 0.2,
        cacheWritePerM: null,
        batchInputPerM: null,
        batchOutputPerM: null,
        cacheStyle: "implicit",
        notes: "Explicit cache writes are not offered. Don't treat a repeated prefix as a pin you control.",
      },
      {
        id: "gemini-4-hydrogen",
        name: "Gemini 4 Hydrogen",
        rung: "mid",
        inputPerM: 1.5,
        outputPerM: 7.5,
        cacheReadPerM: 0.075,
        cacheWritePerM: null,
        batchInputPerM: null,
        batchOutputPerM: null,
        cacheStyle: "implicit",
      },
      {
        id: "gemini-3.5-flash-lite",
        name: "Gemini 3.5 Flash-Lite",
        rung: "small",
        inputPerM: 0.3,
        outputPerM: 2.5,
        cacheReadPerM: 0.03,
        cacheWritePerM: null,
        batchInputPerM: 0.15,
        batchOutputPerM: 1.25,
        cacheStyle: "explicit",
      },
    ],
  },
  {
    id: "mistral",
    name: "Mistral",
    pricingUrl: "https://docs.mistral.ai/llms/inference/pricing/llms.txt",
    models: [
      {
        id: "mistral-large-4",
        name: "Mistral Large 4",
        rung: "flagship",
        inputPerM: 0.7,
        outputPerM: 2.1,
        cacheReadPerM: 0.07,
        cacheWritePerM: null,
        batchInputPerM: null,
        batchOutputPerM: null,
        cacheStyle: "explicit",
      },
      {
        id: "mistral-small-4",
        name: "Mistral Small 4",
        rung: "mid",
        inputPerM: 0.15,
        outputPerM: 0.6,
        cacheReadPerM: null,
        cacheWritePerM: null,
        batchInputPerM: null,
        batchOutputPerM: null,
        cacheStyle: "none",
        notes: "The pricing table left cached input blank. No cache savings until that cell is filled.",
      },
      {
        id: "ministral-3-3b",
        name: "Ministral 3 3B",
        rung: "small",
        inputPerM: 0.1,
        outputPerM: 0.1,
        cacheReadPerM: null,
        cacheWritePerM: null,
        batchInputPerM: null,
        batchOutputPerM: null,
        cacheStyle: "none",
      },
    ],
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    models: [
      {
        id: "deepseek-v4-pro",
        name: "DeepSeek V4 Pro",
        rung: "flagship",
        // Peak window. Off-peak is half, and it is not a batch API.
        inputPerM: 1.32,
        outputPerM: 3.96,
        cacheReadPerM: 0.044,
        cacheWritePerM: null,
        batchInputPerM: null,
        batchOutputPerM: null,
        offPeak: { inputPerM: 0.66, outputPerM: 1.98, cacheReadPerM: 0.022 },
        cacheStyle: "automatic",
      },
      {
        id: "deepseek-v4-flash",
        name: "DeepSeek V4 Flash",
        rung: "small",
        inputPerM: 0.3,
        outputPerM: 1.2,
        cacheReadPerM: 0.006,
        cacheWritePerM: null,
        batchInputPerM: null,
        batchOutputPerM: null,
        offPeak: { inputPerM: 0.15, outputPerM: 0.6, cacheReadPerM: 0.003 },
        cacheStyle: "automatic",
        notes:
          "DeepSeek's public text list on 15 Dec 2026 was two models, not three. No invented mid-tier.",
      },
    ],
  },
  {
    id: "groq",
    name: "Groq",
    pricingUrl: "https://home.cloud.groq.io/pricing",
    models: [
      {
        id: "llama-3.3-70b-versatile",
        name: "Llama 3.3 70B",
        rung: "flagship",
        inputPerM: 0.59,
        outputPerM: 0.79,
        cacheReadPerM: null,
        cacheWritePerM: null,
        batchInputPerM: null,
        batchOutputPerM: null,
        cacheStyle: "none",
        notes: "Open-weight model, hosted by Groq. This rung means 'largest Llama on this host', not a frontier lab model.",
      },
      {
        id: "llama-4-scout",
        name: "Llama 4 Scout",
        rung: "mid",
        inputPerM: 0.11,
        outputPerM: 0.34,
        cacheReadPerM: null,
        cacheWritePerM: null,
        batchInputPerM: null,
        batchOutputPerM: null,
        cacheStyle: "none",
      },
      {
        id: "llama-3.1-8b-instant",
        name: "Llama 3.1 8B Instant",
        rung: "small",
        inputPerM: 0.05,
        outputPerM: 0.08,
        cacheReadPerM: null,
        cacheWritePerM: null,
        batchInputPerM: null,
        batchOutputPerM: null,
        cacheStyle: "none",
      },
    ],
  },
];

export function listModels() {
  const rows = [];
  for (const provider of providers) {
    for (const model of provider.models) {
      rows.push({ provider, model });
    }
  }
  return rows;
}

export function findModel(modelId) {
  for (const provider of providers) {
    const model = provider.models.find((item) => item.id === modelId);
    if (model) return { provider, model };
  }
  return null;
}

// What the browser is allowed to see. Notes stay, nothing secret lives here.
export function publicCatalog() {
  return {
    checkedOn: PRICE_CHECKED_ON,
    providers: providers.map((provider) => ({
      id: provider.id,
      name: provider.name,
      pricingUrl: provider.pricingUrl,
      models: provider.models.map((model) => ({
        id: model.id,
        name: model.name,
        rung: model.rung,
        inputPerM: model.inputPerM,
        outputPerM: model.outputPerM,
        cacheReadPerM: model.cacheReadPerM,
        cacheStyle: model.cacheStyle,
        hasBatchPrice: model.batchInputPerM != null,
        hasOffPeak: Boolean(model.offPeak),
        longPromptAbove: model.longPrompt?.above ?? null,
      })),
    })),
  };
}
