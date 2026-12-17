// Quality bands for the models we will actually recommend.
// Catalog "rung" is the provider's price family (flagship / mid / small).
// It is not a quality tier. Mistral Large 4 is a price flagship and still a
// weak score on the independent index. Llama on Groq is priced here, but it
// is not a recommendation target until it shows up on the same leaderboard.

const FRONTIER = ["claude-fable-5-2", "gpt-6.3-astra", "gemini-4-carbon"];

const CAPABLE = [...FRONTIER, "claude-sonnet-5-5", "gemini-4-hydrogen"];

// Strong enough for ordinary chat, RAG, and summaries. Not for agent plans.
const SIMPLE = [
  ...CAPABLE,
  "claude-haiku-5-5",
  "deepseek-v4-flash",
  "deepseek-v4-pro",
  "gpt-6-luna",
  "mistral-large-4",
];

const WORKS_FOR = {
  chat: SIMPLE,
  rag: SIMPLE,
  summarisation: SIMPLE,
  classification: [...SIMPLE, "gemini-3.5-flash-lite"],
  code: [...CAPABLE, "claude-haiku-5-5", "deepseek-v4-flash"],
  // Cheapest-that-works still means a capable model. A 30-index model
  // dropping a step in a multi-step agent is a fake saving.
  agentic: CAPABLE,
};

const RANK = { unrated: 0, works: 1, capable: 2, frontier: 3 };

const FLOOR = {
  frontier: "frontier",
  "good-enough": "capable",
  cheapest: "works",
};

export function qualityFloor(quality) {
  return FLOOR[quality] || null;
}

export function bandFor(modelId, task) {
  if (FRONTIER.includes(modelId)) return "frontier";
  if (CAPABLE.includes(modelId)) return "capable";
  const works = WORKS_FOR[task] || [];
  if (works.includes(modelId)) return "works";
  return "unrated";
}

export function meetsBar(modelId, task, quality) {
  const need = qualityFloor(quality);
  if (!need) return false;
  return RANK[bandFor(modelId, task)] >= RANK[need];
}

export function tradeoffFor(modelId, task) {
  const band = bandFor(modelId, task);
  if (band === "frontier") {
    return "Sits with the top of the Artificial Analysis index. You pay for that on every token.";
  }
  if (band === "capable") {
    return "Clears ordinary product work. Weaker than the frontier cluster on hard agent and code tasks.";
  }
  if (band === "works") {
    return "Fine for the easy shape of this task. Not the model to trust with the whole job.";
  }
  return "Priced so you can cost your current stack. Not recommended as a replacement; no score we were willing to use.";
}
