import assert from "node:assert/strict";
import test from "node:test";
import { validateIntake } from "./intake-schema.js";

function line(patch = {}) {
  return {
    label: "Support chats",
    modelId: "gpt-6.3-astra",
    modelGuess: "GPT-6.3 Astra",
    requestsPerMonth: 40000,
    avgInputTokens: 1800,
    avgOutputTokens: 350,
    task: "chat",
    quality: "frontier",
    prefixPercent: 65,
    batchPercent: 0,
    inferred: ["avgInputTokens", "avgOutputTokens"],
    ...patch,
  };
}

test("a well-formed intake reply becomes editable form rows", () => {
  const result = validateIntake({ lines: [line()] });
  assert.equal(result.ok, true);
  assert.equal(result.lines[0].modelId, "gpt-6.3-astra");
  assert.equal(result.lines[0].requestsPerMonth, "40000");
  assert.deepEqual(result.lines[0].inferred, ["avgInputTokens", "avgOutputTokens"]);
});

test("a task the engine does not know is rejected", () => {
  const result = validateIntake({ lines: [line({ task: "write-my-novel" })] });
  assert.equal(result.ok, false);
  assert.match(result.error, /task/);
});

test("a prefix above 100 percent is rejected", () => {
  const result = validateIntake({ lines: [line({ prefixPercent: 140 })] });
  assert.equal(result.ok, false);
  assert.match(result.error, /percentage/);
});

test("a model id outside the catalog is rejected", () => {
  const result = validateIntake({ lines: [line({ modelId: "gpt-4-turbo-secret" })] });
  assert.equal(result.ok, false);
  assert.match(result.error, /catalog/);
});

test("a missing model can be matched from the words the user used", () => {
  const result = validateIntake({
    lines: [line({ modelId: "", modelGuess: "we run this on Claude Haiku 5.5", inferred: ["modelId"] })],
  });
  assert.equal(result.ok, true);
  assert.equal(result.lines[0].modelId, "claude-haiku-5-5");
});
