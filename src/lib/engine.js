import { findModel, listModels } from "./catalog.js";
import { monthlyListPrice } from "./list-price.js";
import { bandFor, meetsBar, tradeoffFor } from "./tiers.js";

// Order is the product decision. Cache math on a model you are about to
// abandon is not money you will save, so the model is chosen first.
export const LEVER_ORDER = ["downgrade", "cache", "batch", "routing", "committed"];

export const COMMITTED_DISCOUNT = 0.2;

// Share of requests treated as "easy" and movable to a weaker model.
// Classification and tagging are full of obvious cases. An agent step is not.
// Frontier quality never uses this split: the user said the whole job must stay up there.
export const EASY_SHARE = {
  classification: 0.4,
  summarisation: 0.35,
  chat: 0.2,
  rag: 0.2,
  code: 0.1,
  agentic: 0,
};

const MINUTES_IN_MONTH = 30 * 24 * 60;

// OpenAI's copied write price is the 30-minute cache. Anthropic's is the 5-minute one.
const CACHE_TTL_MINUTES = {
  openai: 30,
  anthropic: 5,
};

function money(value) {
  return Math.round(value * 1e6) / 1e6;
}

function readCount(raw) {
  if (typeof raw === "string" && raw.trim() === "") return null;
  if (raw == null) return null;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) return null;
  return value;
}

function readShare(raw) {
  const value = readCount(raw);
  if (value == null || value > 100) return null;
  return value / 100;
}

function ratesFor(model, inputTokens) {
  if (model.longPrompt && inputTokens > model.longPrompt.above) {
    const inputPerM = model.longPrompt.inputPerM;
    const writeMultiplier =
      model.cacheWritePerM != null && model.inputPerM > 0 ? model.cacheWritePerM / model.inputPerM : null;
    return {
      inputPerM,
      outputPerM: model.longPrompt.outputPerM,
      cacheReadPerM: model.longPrompt.cacheReadPerM ?? null,
      cacheWritePerM: writeMultiplier == null ? null : inputPerM * writeMultiplier,
      steppedUp: true,
    };
  }
  return {
    inputPerM: model.inputPerM,
    outputPerM: model.outputPerM,
    cacheReadPerM: model.cacheReadPerM,
    cacheWritePerM: model.cacheWritePerM,
    steppedUp: false,
  };
}

// Null means "do not cache": missing price, implicit cache, or a write that
// costs more than just sending the tokens.
export function prefixRate(providerId, model, rates, requests) {
  if (model.cacheStyle === "none" || model.cacheStyle === "implicit") return null;
  if (rates.cacheReadPerM == null) return null;

  const ttl = CACHE_TTL_MINUTES[providerId];
  if (rates.cacheWritePerM == null || !ttl) {
    return rates.cacheReadPerM < rates.inputPerM ? rates.cacheReadPerM : null;
  }

  const windows = MINUTES_IN_MONTH / ttl;
  const perWindow = requests / windows;
  const writeFraction = perWindow >= 1 ? 1 / perWindow : 1;
  const blended = writeFraction * rates.cacheWritePerM + (1 - writeFraction) * rates.cacheReadPerM;
  if (blended >= rates.inputPerM) return null;
  return blended;
}

function costSlice(prefix, requests, inputTokens, outputTokens, inputRate, outputRate, cachedPrefixRate) {
  const prefixTokens = inputTokens * prefix;
  const freshTokens = inputTokens - prefixTokens;
  const prefixRateUsed = cachedPrefixRate == null ? inputRate : cachedPrefixRate;
  const inputUsd = (requests * (freshTokens * inputRate + prefixTokens * prefixRateUsed)) / 1_000_000;
  const outputUsd = (requests * outputTokens * outputRate) / 1_000_000;
  return inputUsd + outputUsd;
}

// List price, then cache, then batch on the share that can wait.
// Batch uses the published batch rates. Cache on that share is scaled by the
// same input discount, which is how OpenAI's batch cache column behaves.
export function billWithLevers(providerId, model, requests, inputTokens, outputTokens, prefix, batchShare) {
  const rates = ratesFor(model, inputTokens);
  const cachedPrefix = prefixRate(providerId, model, rates, requests);
  const allCached = costSlice(
    prefix,
    requests,
    inputTokens,
    outputTokens,
    rates.inputPerM,
    rates.outputPerM,
    cachedPrefix,
  );

  const canBatch =
    batchShare > 0 && model.batchInputPerM != null && model.batchOutputPerM != null && !rates.steppedUp;

  if (!canBatch) {
    return { usd: allCached, cachedPrefix: cachedPrefix != null };
  }

  const liveRequests = requests * (1 - batchShare);
  const batchRequests = requests * batchShare;
  const ratio = rates.inputPerM > 0 ? model.batchInputPerM / rates.inputPerM : 1;
  const batchPrefix = cachedPrefix == null ? null : cachedPrefix * ratio;
  const liveUsd = costSlice(
    prefix,
    liveRequests,
    inputTokens,
    outputTokens,
    rates.inputPerM,
    rates.outputPerM,
    cachedPrefix,
  );
  const batchUsd = costSlice(
    prefix,
    batchRequests,
    inputTokens,
    outputTokens,
    model.batchInputPerM,
    model.batchOutputPerM,
    batchPrefix,
  );
  return { usd: liveUsd + batchUsd, cachedPrefix: cachedPrefix != null };
}

function cheaperList(line, candidate, incumbentUsd) {
  const bill = monthlyListPrice(line, candidate);
  if (!bill) return false;
  return bill.usd < incumbentUsd - 0.0005;
}

function pickModel(line, current) {
  const currentBill = monthlyListPrice(line, current.model);
  let chosen = current;
  let chosenUsd = currentBill.usd;

  if (meetsBar(current.model.id, line.task, line.quality)) {
    for (const candidate of listModels()) {
      if (!meetsBar(candidate.model.id, line.task, line.quality)) continue;
      if (cheaperList(line, candidate.model, chosenUsd)) {
        chosen = candidate;
        chosenUsd = monthlyListPrice(line, candidate.model).usd;
      }
    }
  }

  return { chosen, listUsd: chosenUsd, currentUsd: currentBill.usd };
}

function routeTarget(line, kept) {
  if (line.quality === "frontier") return null;
  const share = EASY_SHARE[line.task] || 0;
  if (share <= 0) return null;

  let target = null;
  let targetUsd = Infinity;
  for (const candidate of listModels()) {
    if (bandFor(candidate.model.id, line.task) !== "works" && bandFor(candidate.model.id, line.task) !== "capable" && bandFor(candidate.model.id, line.task) !== "frontier") {
      continue;
    }
    // Easy traffic may drop to "works". It may not drop off the board.
    if (!meetsBar(candidate.model.id, line.task, "cheapest")) continue;
    const bill = monthlyListPrice(line, candidate.model);
    if (!bill || bill.usd >= targetUsd - 0.0005) continue;
    target = candidate;
    targetUsd = bill.usd;
  }

  if (!target || target.model.id === kept.model.id) return null;
  const keptBill = monthlyListPrice(line, kept.model);
  if (!keptBill || targetUsd >= keptBill.usd - 0.0005) return null;
  return { target, share };
}

function topOptions(line) {
  const ranked = [];
  for (const candidate of listModels()) {
    if (!meetsBar(candidate.model.id, line.task, line.quality)) continue;
    const bill = monthlyListPrice(line, candidate.model);
    if (!bill) continue;
    ranked.push({
      id: candidate.model.id,
      name: candidate.model.name,
      providerName: candidate.provider.name,
      tier: bandFor(candidate.model.id, line.task),
      listUsd: money(bill.usd),
      tradeoff: tradeoffFor(candidate.model.id, line.task),
    });
  }
  ranked.sort((a, b) => a.listUsd - b.listUsd || (a.id < b.id ? -1 : 1));
  return ranked.slice(0, 3);
}

function sentence(line, picked, downgraded) {
  const task = line.task || "this job";
  if (!meetsBar(picked.model.id, line.task, line.quality)) {
    return `Nothing cheaper still clears your quality bar for ${task}, so this row stays put. A pricier upgrade is not counted as savings.`;
  }
  if (downgraded) {
    return `Run ${task} on ${picked.model.name}, the cheapest model in the catalog that still meets “${line.quality}”.`;
  }
  return `Stay on ${picked.model.name}. A cheaper swap either misses the bar or does not actually cost less.`;
}

export function optimizeLine(line) {
  const found = line?.modelId ? findModel(line.modelId) : null;
  const requests = readCount(line?.requestsPerMonth);
  const inputTokens = readCount(line?.avgInputTokens);
  const outputTokens = readCount(line?.avgOutputTokens);
  const prefix = readShare(line?.prefixPercent);
  const batchShare = readShare(line?.batchPercent);

  if (!found || requests == null || inputTokens == null || outputTokens == null || prefix == null || batchShare == null) {
    return {
      id: line?.id ?? null,
      modelName: found ? found.model.name : null,
      providerName: found ? found.provider.name : null,
      usd: null,
      optimizedUsd: null,
      levers: [],
    };
  }

  const picked = pickModel(line, found);
  const kept = picked.chosen;
  const afterDowngrade = picked.listUsd;
  const downgradeSavings = money(picked.currentUsd - afterDowngrade);

  const cachedOnly = billWithLevers(kept.provider.id, kept.model, requests, inputTokens, outputTokens, prefix, 0);
  const cacheSavings = money(Math.max(0, afterDowngrade - cachedOnly.usd));
  const prefixUsed = cacheSavings > 0 ? prefix : 0;
  const afterCache = afterDowngrade - cacheSavings;

  // Batch sees the prefix only if cache already paid for itself.
  const batched = billWithLevers(
    kept.provider.id,
    kept.model,
    requests,
    inputTokens,
    outputTokens,
    prefixUsed,
    batchShare,
  );
  const batchSavingsFinal = money(Math.max(0, afterCache - batched.usd));
  const afterBatch = afterCache - batchSavingsFinal;

  const hop = routeTarget(line, kept);
  let routingSavings = 0;
  let afterRoute = afterBatch;
  let routeDetail = "No easy share moved. Frontier work stays on one model, and agent steps are not split.";
  if (hop) {
    const stay = billWithLevers(
      kept.provider.id,
      kept.model,
      requests * (1 - hop.share),
      inputTokens,
      outputTokens,
      prefixUsed,
      batchShare,
    );
    const easy = billWithLevers(
      hop.target.provider.id,
      hop.target.model,
      requests * hop.share,
      inputTokens,
      outputTokens,
      0,
      batchShare,
    );
    // The easy slice does not keep the big model's cached prefix. It is a
    // different system prompt on a smaller model, so we don't reuse that cache.
    const routed = stay.usd + easy.usd;
    routingSavings = money(Math.max(0, afterBatch - routed));
    afterRoute = afterBatch - routingSavings;
    routeDetail = `${Math.round(hop.share * 100)}% of requests go to ${hop.target.model.name}. The rest stay on ${kept.model.name}.`;
  }

  const committedSavings = money(afterRoute * COMMITTED_DISCOUNT);
  const optimizedUsd = money(afterRoute - committedSavings);

  const levers = [
    {
      id: "downgrade",
      label: "Cheaper model",
      savingsUsd: downgradeSavings,
      appliedToModelId: kept.model.id,
      detail:
        kept.model.id === found.model.id
          ? "Kept the current model."
          : `Replaced ${found.model.name} with ${kept.model.name} before any cache math.`,
    },
    {
      id: "cache",
      label: "Prompt cache",
      savingsUsd: cacheSavings,
      appliedToModelId: kept.model.id,
      detail: cachedOnly.cachedPrefix
        ? "Repeated prefix is priced at this model's cache rate, with writes spread across the month."
        : "No cache saving booked. The provider's cache is implicit, unpublished, or the write costs more than it saves at this volume.",
    },
    {
      id: "batch",
      label: "Batch pricing",
      savingsUsd: batchSavingsFinal,
      appliedToModelId: kept.model.id,
      detail:
        batchSavingsFinal > 0
          ? "Only the share that can wait 24 hours moves to the published batch rate."
          : "No published batch rate on this model, or none of the traffic can wait.",
    },
    {
      id: "routing",
      label: "Route the easy share",
      savingsUsd: routingSavings,
      appliedToModelId: kept.model.id,
      detail: routeDetail,
    },
    {
      id: "committed",
      label: "Meterline 20%",
      savingsUsd: committedSavings,
      appliedToModelId: kept.model.id,
      detail: "Flat 20% off the bill that is left. Not 20% off the original invoice.",
    },
  ];

  return {
    id: line.id,
    modelName: found.model.name,
    providerName: found.provider.name,
    usd: money(picked.currentUsd),
    steppedUp: monthlyListPrice(line, found.model).steppedUp,
    optimizedUsd,
    annualSavingsUsd: money((picked.currentUsd - optimizedUsd) * 12),
    recommendedModelId: kept.model.id,
    recommendedName: kept.model.name,
    recommendedTier: bandFor(kept.model.id, line.task),
    reason: sentence(line, kept, kept.model.id !== found.model.id),
    levers,
    options: topOptions(line),
  };
}

export function optimizeDraft(lines) {
  const rows = (lines || []).map((line) => optimizeLine(line));
  const ready = rows.filter((row) => row.usd != null);
  const totalUsd = ready.reduce((sum, row) => sum + row.usd, 0);
  const optimizedUsd = ready.reduce((sum, row) => sum + row.optimizedUsd, 0);
  return {
    rows,
    pricedCount: ready.length,
    lineCount: rows.length,
    totalUsd: ready.length ? money(totalUsd) : null,
    optimizedUsd: ready.length ? money(optimizedUsd) : null,
    annualSavingsUsd: ready.length ? money((totalUsd - optimizedUsd) * 12) : null,
    leverOrder: LEVER_ORDER,
  };
}
