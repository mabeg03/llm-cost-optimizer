import { findModel } from "./catalog.js";
import { QUALITIES, TASKS } from "./draft.js";

const TASK_IDS = new Set(TASKS.map((item) => item.id));
const QUALITY_IDS = new Set(QUALITIES.map((item) => item.id));
const MAX_ID_CHARS = 8000;

function toBase64Url(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(id) {
  const padded = id.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

// Public reports carry the workload only. No email, no company name.
export function encodeReport(lines) {
  const slim = lines.map((line) => ({
    label: String(line.label || "").slice(0, 80),
    modelId: line.modelId,
    requestsPerMonth: String(line.requestsPerMonth),
    avgInputTokens: String(line.avgInputTokens),
    avgOutputTokens: String(line.avgOutputTokens),
    task: line.task,
    quality: line.quality,
    prefixPercent: String(line.prefixPercent),
    batchPercent: String(line.batchPercent),
  }));
  return toBase64Url(JSON.stringify(slim));
}

export function decodeReport(id) {
  if (!id || id.length > MAX_ID_CHARS) return null;
  try {
    const parsed = JSON.parse(fromBase64Url(id));
    if (!Array.isArray(parsed) || parsed.length === 0 || parsed.length > 12) return null;
    const lines = [];
    for (const [index, line] of parsed.entries()) {
      if (!line || !findModel(line.modelId) || !TASK_IDS.has(line.task) || !QUALITY_IDS.has(line.quality)) {
        return null;
      }
      lines.push({
        id: `report-${index}`,
        label: String(line.label || "").slice(0, 80),
        modelId: line.modelId,
        requestsPerMonth: String(line.requestsPerMonth),
        avgInputTokens: String(line.avgInputTokens),
        avgOutputTokens: String(line.avgOutputTokens),
        task: line.task,
        quality: line.quality,
        prefixPercent: String(line.prefixPercent),
        batchPercent: String(line.batchPercent),
      });
    }
    return lines;
  } catch {
    return null;
  }
}
