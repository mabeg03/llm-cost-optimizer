import assert from "node:assert/strict";
import test from "node:test";
import { LEVER_ORDER, optimizeLine } from "./engine.js";

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 0.001, `${actual} is not within 0.001 of ${expected}`);
}

function lever(row, id) {
  return row.levers.find((item) => item.id === id);
}

function sumLevers(row) {
  return row.levers.reduce((sum, item) => sum + item.savingsUsd, 0);
}

test("lever order is downgrade, then cache, then batch, then routing, then the 20% discount", () => {
  assert.deepEqual(LEVER_ORDER, ["downgrade", "cache", "batch", "routing", "committed"]);
});

test("batch pricing discounts only the share that can wait", () => {
  const row = optimizeLine({
    id: "batch",
    modelId: "gpt-6-luna",
    task: "classification",
    quality: "cheapest",
    requestsPerMonth: "1",
    avgInputTokens: "1000000",
    avgOutputTokens: "0",
    prefixPercent: "0",
    batchPercent: "50",
  });

  // Whole-bill batch would save $0.05. Half the traffic saves $0.025.
  close(lever(row, "batch").savingsUsd, 0.025);
  close(lever(row, "downgrade").savingsUsd, 0);
  close(row.usd - row.optimizedUsd, sumLevers(row));
});

test("a single monthly request does not get cache savings when the write costs more than the read", () => {
  const row = optimizeLine({
    id: "cold",
    modelId: "gpt-6-luna",
    task: "classification",
    quality: "cheapest",
    requestsPerMonth: "1",
    avgInputTokens: "1000000",
    avgOutputTokens: "0",
    prefixPercent: "100",
    batchPercent: "0",
  });

  close(lever(row, "cache").savingsUsd, 0);
  assert.match(lever(row, "cache").detail, /write costs more|implicit|unpublished/);
});

test("a warm prefix is billed at the blended cache rate of the model you keep", () => {
  const row = optimizeLine({
    id: "warm",
    modelId: "gpt-6-luna",
    task: "classification",
    quality: "cheapest",
    requestsPerMonth: "14400",
    avgInputTokens: "1000000",
    avgOutputTokens: "0",
    prefixPercent: "100",
    batchPercent: "0",
  });

  // 10 requests per 30-minute window. Write weight 0.1, read weight 0.9.
  // Blended prefix rate = 0.0215 vs list 0.10, on $1,440 of input.
  close(row.usd, 1440);
  close(lever(row, "cache").savingsUsd, 1130.4);
  assert.equal(lever(row, "cache").appliedToModelId, "gpt-6-luna");
  close(row.usd - row.optimizedUsd, sumLevers(row));
});

test("frontier quality will not move the job onto Luna, Haiku, or Flash-Lite", () => {
  const row = optimizeLine({
    id: "front",
    modelId: "gpt-6.3-astra",
    task: "chat",
    quality: "frontier",
    requestsPerMonth: "10",
    avgInputTokens: "1000000",
    avgOutputTokens: "0",
    prefixPercent: "0",
    batchPercent: "0",
  });

  assert.equal(row.recommendedModelId, "gemini-4-carbon");
  assert.equal(lever(row, "routing").savingsUsd, 0);
  for (const option of row.options) {
    assert.equal(option.tier, "frontier");
  }
});

test("cache savings are not also taken on the model you just replaced", () => {
  const row = optimizeLine({
    id: "once",
    modelId: "gpt-6.3-astra",
    task: "classification",
    quality: "cheapest",
    requestsPerMonth: "14400",
    avgInputTokens: "1000000",
    avgOutputTokens: "0",
    prefixPercent: "100",
    batchPercent: "0",
  });

  assert.equal(row.recommendedModelId, "gpt-6-luna");
  assert.equal(lever(row, "cache").appliedToModelId, "gpt-6-luna");
  // Astra's own cache discount on this row is hundreds of dollars.
  // Booking it on top of the downgrade would push the optimised bill through zero.
  assert.ok(lever(row, "cache").savingsUsd < 1200);
  assert.ok(row.optimizedUsd > 0);
  close(row.usd - row.optimizedUsd, sumLevers(row));
  const bookedTwice = lever(row, "downgrade").savingsUsd + lever(row, "cache").savingsUsd;
  assert.ok(bookedTwice < row.usd);
});

test("Meterline's 20% comes off the remaining bill, not the original invoice", () => {
  const row = optimizeLine({
    id: "commit",
    modelId: "gemini-4-carbon",
    task: "agentic",
    quality: "frontier",
    requestsPerMonth: "10",
    avgInputTokens: "1000000",
    avgOutputTokens: "0",
    prefixPercent: "100",
    batchPercent: "100",
  });

  close(row.usd, 40);
  close(lever(row, "downgrade").savingsUsd, 0);
  close(lever(row, "cache").savingsUsd, 0);
  close(lever(row, "batch").savingsUsd, 0);
  close(lever(row, "routing").savingsUsd, 0);
  close(lever(row, "committed").savingsUsd, 8);
  close(row.optimizedUsd, 32);
});

test("good-enough classification routes only the easy share, and frontier does not", () => {
  const relaxed = optimizeLine({
    id: "route",
    modelId: "gemini-4-hydrogen",
    task: "classification",
    quality: "good-enough",
    requestsPerMonth: "10",
    avgInputTokens: "1000000",
    avgOutputTokens: "0",
    prefixPercent: "0",
    batchPercent: "0",
  });
  const strict = optimizeLine({
    ...{
      id: "strict",
      modelId: "gemini-4-carbon",
      task: "classification",
      quality: "frontier",
      requestsPerMonth: "10",
      avgInputTokens: "1000000",
      avgOutputTokens: "0",
      prefixPercent: "0",
      batchPercent: "0",
    },
  });

  assert.equal(relaxed.recommendedModelId, "gemini-4-hydrogen");
  close(lever(relaxed, "routing").savingsUsd, 5.6);
  close(lever(strict, "routing").savingsUsd, 0);
  close(relaxed.usd - relaxed.optimizedUsd, sumLevers(relaxed));
});
