import { findModel, listModels } from "./catalog.js";
import { QUALITIES, TASKS, makeLineId } from "./draft.js";

const TASK_IDS = new Set(TASKS.map((item) => item.id));
const QUALITY_IDS = new Set(QUALITIES.map((item) => item.id));

export const INTAKE_FIELDS = [
  "label",
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "task",
  "quality",
  "prefixPercent",
  "batchPercent",
];

function asText(value, max) {
  if (value == null) return "";
  if (typeof value !== "string") return null;
  return value.trim().slice(0, max);
}

function asCount(value) {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed) && parsed >= 0) return parsed;
  }
  return null;
}

function matchModel(modelId, modelGuess) {
  if (modelId && findModel(modelId)) return modelId;
  const needle = (modelGuess || "").toLowerCase();
  if (!needle) return "";
  for (const { model } of listModels()) {
    if (needle.includes(model.id.toLowerCase()) || needle.includes(model.name.toLowerCase())) {
      return model.id;
    }
  }
  return "";
}

// The model is not trusted. This is the only gate between its JSON and the form.
export function validateIntake(payload) {
  if (!payload || typeof payload !== "object" || !Array.isArray(payload.lines)) {
    return { ok: false, error: "The reply was not a list of workload lines." };
  }
  if (payload.lines.length === 0 || payload.lines.length > 12) {
    return { ok: false, error: "The reply needs between 1 and 12 workload lines." };
  }

  const lines = [];
  for (const [index, raw] of payload.lines.entries()) {
    if (!raw || typeof raw !== "object") {
      return { ok: false, error: `Line ${index + 1} was not an object.` };
    }

    const label = asText(raw.label, 80);
    const modelGuess = asText(raw.modelGuess, 80);
    if (label == null || modelGuess == null) {
      return { ok: false, error: `Line ${index + 1} had a label that was not text.` };
    }
    if (!TASK_IDS.has(raw.task)) {
      return { ok: false, error: `Line ${index + 1} used a task we do not price.` };
    }
    if (!QUALITY_IDS.has(raw.quality)) {
      return { ok: false, error: `Line ${index + 1} used a quality bar we do not price.` };
    }

    const requests = asCount(raw.requestsPerMonth);
    const inputTokens = asCount(raw.avgInputTokens);
    const outputTokens = asCount(raw.avgOutputTokens);
    const prefix = asCount(raw.prefixPercent);
    const batch = asCount(raw.batchPercent);
    if ([requests, inputTokens, outputTokens, prefix, batch].some((value) => value == null)) {
      return { ok: false, error: `Line ${index + 1} was missing a number.` };
    }
    if (prefix > 100 || batch > 100) {
      return { ok: false, error: `Line ${index + 1} had a percentage above 100.` };
    }

    const requestedId = typeof raw.modelId === "string" ? raw.modelId.trim() : "";
    if (requestedId && !findModel(requestedId)) {
      return { ok: false, error: `Line ${index + 1} named a model that is not in the catalog.` };
    }

    const inferred = Array.isArray(raw.inferred)
      ? raw.inferred.filter((field) => INTAKE_FIELDS.includes(field))
      : [];

    const modelId = matchModel(requestedId, modelGuess);
    if (!modelId && !inferred.includes("modelId")) inferred.push("modelId");

    lines.push({
      id: makeLineId(),
      label,
      modelId,
      requestsPerMonth: String(requests),
      avgInputTokens: String(inputTokens),
      avgOutputTokens: String(outputTokens),
      task: raw.task,
      quality: raw.quality,
      prefixPercent: String(prefix),
      batchPercent: String(batch),
      inferred,
    });
  }

  return { ok: true, lines };
}
