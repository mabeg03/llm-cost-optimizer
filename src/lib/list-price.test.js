import assert from "node:assert/strict";
import test from "node:test";
import { findModel } from "./catalog.js";
import { draftProblems, lineProblems } from "./draft.js";
import { monthlyListPrice, priceDraft } from "./list-price.js";

test("a million input tokens at $2 is two dollars, times the request count", () => {
  const { model } = findModel("gpt-6.2-sol");
  const bill = monthlyListPrice(
    { requestsPerMonth: 2, avgInputTokens: 1_000_000, avgOutputTokens: 0 },
    model,
  );
  assert.equal(bill.usd, 4);
  assert.equal(bill.steppedUp, false);
});

test("output tokens use the output rate, not the input rate", () => {
  const { model } = findModel("gpt-6-luna");
  const bill = monthlyListPrice(
    { requestsPerMonth: 1, avgInputTokens: 0, avgOutputTokens: 1_000_000 },
    model,
  );
  assert.equal(bill.usd, 0.5);
});

test("Haiku crosses onto the long-prompt rate after 100k input tokens", () => {
  const { model } = findModel("claude-haiku-5-5");
  const shortBill = monthlyListPrice(
    { requestsPerMonth: 1, avgInputTokens: 100_000, avgOutputTokens: 0 },
    model,
  );
  const longBill = monthlyListPrice(
    { requestsPerMonth: 1, avgInputTokens: 100_001, avgOutputTokens: 0 },
    model,
  );
  assert.equal(shortBill.steppedUp, false);
  assert.equal(longBill.steppedUp, true);
  assert.ok(longBill.usd > shortBill.usd * 4);
});

test("an unfinished row is left out of the total instead of counting as $0", () => {
  const quote = priceDraft([
    {
      id: "a",
      modelId: "gpt-6-luna",
      requestsPerMonth: "1",
      avgInputTokens: "1000000",
      avgOutputTokens: "0",
    },
    {
      id: "b",
      modelId: "gpt-6-luna",
      requestsPerMonth: "",
      avgInputTokens: "1000000",
      avgOutputTokens: "0",
    },
  ]);
  assert.equal(quote.pricedCount, 1);
  assert.equal(quote.totalUsd, 0.1);
});

test("blank token fields are not priced as zero", () => {
  const { model } = findModel("gemini-4-carbon");
  const bill = monthlyListPrice(
    { requestsPerMonth: "", avgInputTokens: "100", avgOutputTokens: "20" },
    model,
  );
  assert.equal(bill, null);
});

test("a prefix share above 100 is rejected", () => {
  const problems = lineProblems({
    modelId: "gpt-6-luna",
    task: "chat",
    quality: "cheapest",
    requestsPerMonth: "10",
    avgInputTokens: "100",
    avgOutputTokens: "20",
    prefixPercent: "140",
    batchPercent: "0",
  });
  assert.ok(problems.some((problem) => problem.includes("Repeated prefix")));
});

test("an unknown task does not sneak through as valid", () => {
  const problems = draftProblems({
    version: 1,
    lines: [
      {
        modelId: "llama-3.1-8b-instant",
        task: "email-the-ceo",
        quality: "frontier",
        requestsPerMonth: "1",
        avgInputTokens: "1",
        avgOutputTokens: "1",
        prefixPercent: "0",
        batchPercent: "0",
      },
    ],
  });
  assert.equal(problems.length, 1);
  assert.match(problems[0], /Task type/);
});
