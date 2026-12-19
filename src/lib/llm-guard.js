// Intake uses GPT-6 Luna. Worst case below assumes the whole prompt and the
// whole completion hit the caps, so the dollar counter cannot under-count.
export const INTAKE_MODEL = "gpt-6-luna";
export const MAX_DESCRIPTION_CHARS = 2000;
export const MAX_OUTPUT_TOKENS = 1200;
export const INTAKE_TIMEOUT_MS = 12000;
export const DAILY_SPEND_CAP_USD = 5;
export const IP_LIMIT_PER_HOUR = 8;

const LUNA_INPUT_PER_M = 0.1;
const LUNA_OUTPUT_PER_M = 0.5;

// Rough ceiling: 2,000 characters is under 1,000 tokens, plus the system prompt.
const WORST_INPUT_TOKENS = 2500;

export function worstCaseCallUsd() {
  return (WORST_INPUT_TOKENS * LUNA_INPUT_PER_M + MAX_OUTPUT_TOKENS * LUNA_OUTPUT_PER_M) / 1_000_000;
}

export function callCostUsd(usage) {
  const input = Number(usage?.prompt_tokens);
  const output = Number(usage?.completion_tokens);
  if (!Number.isFinite(input) || !Number.isFinite(output) || input < 0 || output < 0) {
    return worstCaseCallUsd();
  }
  return (input * LUNA_INPUT_PER_M + output * LUNA_OUTPUT_PER_M) / 1_000_000;
}

// Process memory. A restart clears it, and two server instances do not share it.
// The per-call ceiling is what keeps one visitor from burning the key even then:
// worst case is well under a cent, and the daily cap stops the process at $5.
const hits = new Map();
let spendDay = "";
let spentUsd = 0;

function utcDay() {
  return new Date().toISOString().slice(0, 10);
}

export function clientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "local";
}

export function allowIp(ip) {
  const now = Date.now();
  const windowStart = now - 60 * 60 * 1000;
  const recent = (hits.get(ip) || []).filter((stamp) => stamp > windowStart);
  if (recent.length >= IP_LIMIT_PER_HOUR) {
    hits.set(ip, recent);
    return false;
  }
  recent.push(now);
  hits.set(ip, recent);
  return true;
}

export function spendState() {
  const day = utcDay();
  if (day !== spendDay) {
    spendDay = day;
    spentUsd = 0;
  }
  return { day, spentUsd, remainingUsd: Math.max(0, DAILY_SPEND_CAP_USD - spentUsd) };
}

export function canSpend() {
  const state = spendState();
  return state.spentUsd + worstCaseCallUsd() <= DAILY_SPEND_CAP_USD;
}

export function recordSpend(usd) {
  spendState();
  spentUsd += usd;
  return spendState();
}
