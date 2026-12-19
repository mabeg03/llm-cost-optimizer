export const TASKS = [
  { id: "chat", label: "Chat" },
  { id: "classification", label: "Classification / extraction" },
  { id: "summarisation", label: "Summarisation" },
  { id: "code", label: "Code generation" },
  { id: "rag", label: "RAG / Q&A" },
  { id: "agentic", label: "Agentic / multi-step" },
];

export const QUALITIES = [
  { id: "frontier", label: "Must stay frontier" },
  { id: "good-enough", label: "Good enough is fine" },
  { id: "cheapest", label: "Cheapest that works" },
];

export const DRAFT_KEY = "stackfare.draft.v1";
const DRAFT_EVENT = "stackfare-draft";

// Holds the blank worksheet before anything is written to localStorage,
// so a re-render doesn't mint a new row id on every pass.
let memoryDraft = null;

const TASK_IDS = new Set(TASKS.map((item) => item.id));
const QUALITY_IDS = new Set(QUALITIES.map((item) => item.id));

export function makeLineId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `line-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function blankLine() {
  return {
    id: makeLineId(),
    label: "",
    modelId: "",
    requestsPerMonth: "",
    avgInputTokens: "",
    avgOutputTokens: "",
    task: "chat",
    quality: "good-enough",
    prefixPercent: "0",
    batchPercent: "0",
  };
}

export function freshDraft() {
  return { version: 1, lines: [blankLine()] };
}

// The brief's support-bot story, with token counts I made up so the form isn't empty.
// The UI says these are samples.
export function sampleDraft() {
  return {
    version: 1,
    lines: [
      {
        id: makeLineId(),
        label: "Support chats",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: "40000",
        avgInputTokens: "1800",
        avgOutputTokens: "350",
        task: "chat",
        quality: "frontier",
        prefixPercent: "65",
        batchPercent: "0",
      },
      {
        id: makeLineId(),
        label: "Nightly ticket tags",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: "200000",
        avgInputTokens: "700",
        avgOutputTokens: "40",
        task: "classification",
        quality: "good-enough",
        prefixPercent: "45",
        batchPercent: "100",
      },
    ],
  };
}

function percentProblem(raw, label) {
  if (raw === "" || raw == null) return `${label} is empty.`;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    return `${label} needs a number from 0 to 100.`;
  }
  return null;
}

function countProblem(raw, label) {
  if (raw === "" || raw == null) return `${label} is empty.`;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) return `${label} needs a number that isn't negative.`;
  return null;
}

export function lineProblems(line) {
  const problems = [];
  if (!line.modelId) problems.push("Pick a model.");
  if (!TASK_IDS.has(line.task)) problems.push("Task type isn't one we know.");
  if (!QUALITY_IDS.has(line.quality)) problems.push("Quality bar isn't one we know.");

  for (const problem of [
    countProblem(line.requestsPerMonth, "Requests per month"),
    countProblem(line.avgInputTokens, "Input tokens"),
    countProblem(line.avgOutputTokens, "Output tokens"),
    percentProblem(line.prefixPercent, "Repeated prefix"),
    percentProblem(line.batchPercent, "Share that can wait"),
  ]) {
    if (problem) problems.push(problem);
  }

  return problems;
}

export function draftProblems(draft) {
  if (!draft || draft.version !== 1 || !Array.isArray(draft.lines) || draft.lines.length === 0) {
    return ["The draft is empty."];
  }
  return draft.lines.flatMap((line, index) =>
    lineProblems(line).map((problem) => `Line ${index + 1}: ${problem}`),
  );
}

export function parseDraft(raw) {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.lines) || parsed.lines.length === 0) {
      return null;
    }
    return {
      version: 1,
      lines: parsed.lines,
      savedAt: parsed.savedAt,
      review: parsed.review === true,
    };
  } catch {
    return null;
  }
}

export function subscribeDraft(onChange) {
  window.addEventListener(DRAFT_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(DRAFT_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function draftSnapshot() {
  const stored = localStorage.getItem(DRAFT_KEY);
  if (stored) return stored;
  if (!memoryDraft) memoryDraft = freshDraft();
  return JSON.stringify(memoryDraft);
}

// Same string on the server and on the first client paint. A random id here
// would make React throw a hydration mismatch.
const SERVER_DRAFT = JSON.stringify({
  version: 1,
  lines: [
    {
      id: "blank",
      label: "",
      modelId: "",
      requestsPerMonth: "",
      avgInputTokens: "",
      avgOutputTokens: "",
      task: "chat",
      quality: "good-enough",
      prefixPercent: "0",
      batchPercent: "0",
    },
  ],
});

export function draftServerSnapshot() {
  return SERVER_DRAFT;
}

export function saveDraft(draft) {
  memoryDraft = draft;
  if (typeof localStorage === "undefined") return;
  const payload = {
    version: 1,
    savedAt: new Date().toISOString(),
    review: draft.review === true,
    lines: draft.lines,
  };
  localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
  window.dispatchEvent(new Event(DRAFT_EVENT));
}
