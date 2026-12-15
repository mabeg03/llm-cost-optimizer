import { findModel } from "./catalog.js";

// List price only. Caching, batch, routing, and the Meterline discount
// are a different function on purpose, so they can't sneak into this number.

export function ratesForPrompt(model, inputTokens) {
  if (model.longPrompt && inputTokens > model.longPrompt.above) {
    return {
      inputPerM: model.longPrompt.inputPerM,
      outputPerM: model.longPrompt.outputPerM,
      steppedUp: true,
    };
  }
  return {
    inputPerM: model.inputPerM,
    outputPerM: model.outputPerM,
    steppedUp: false,
  };
}

function readCount(raw) {
  if (typeof raw === "string" && raw.trim() === "") return null;
  if (raw == null) return null;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) return null;
  return value;
}

export function monthlyListPrice(line, model) {
  const requests = readCount(line.requestsPerMonth);
  const inputTokens = readCount(line.avgInputTokens);
  const outputTokens = readCount(line.avgOutputTokens);

  if (requests == null || inputTokens == null || outputTokens == null) {
    return null;
  }

  const rates = ratesForPrompt(model, inputTokens);
  const inputBill = (requests * inputTokens * rates.inputPerM) / 1_000_000;
  const outputBill = (requests * outputTokens * rates.outputPerM) / 1_000_000;

  return {
    usd: inputBill + outputBill,
    inputUsd: inputBill,
    outputUsd: outputBill,
    steppedUp: rates.steppedUp,
  };
}

export function priceDraft(lines) {
  const rows = lines.map((line) => {
    const found = line.modelId ? findModel(line.modelId) : null;
    const priced = found ? monthlyListPrice(line, found.model) : null;
    return {
      id: line.id,
      modelName: found ? found.model.name : null,
      providerName: found ? found.provider.name : null,
      priced,
    };
  });

  const ready = rows.filter((row) => row.priced);
  const total = ready.reduce((sum, row) => sum + row.priced.usd, 0);

  return {
    rows,
    pricedCount: ready.length,
    lineCount: rows.length,
    totalUsd: ready.length ? total : null,
  };
}

export function formatUsd(amount) {
  if (amount == null || Number.isNaN(amount)) return "—";
  const digits = amount >= 100 ? 0 : 2;
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}
