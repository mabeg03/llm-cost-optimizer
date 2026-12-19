import { intakeSystemPrompt, intakeUserPrompt } from "../../../lib/intake-prompt.js";
import { validateIntake } from "../../../lib/intake-schema.js";
import {
  INTAKE_MODEL,
  INTAKE_TIMEOUT_MS,
  MAX_DESCRIPTION_CHARS,
  MAX_OUTPUT_TOKENS,
  allowIp,
  callCostUsd,
  canSpend,
  clientIp,
  recordSpend,
} from "../../../lib/llm-guard.js";

function fallback(message, status) {
  return Response.json(
    {
      fallback: true,
      message,
    },
    { status },
  );
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return fallback("That description was not readable. Use the form below.", 400);
  }

  const description = typeof body?.description === "string" ? body.description.trim() : "";
  if (description.length < 12) {
    return fallback("Write a bit more about the workload, or use the form below.", 400);
  }
  if (description.length > MAX_DESCRIPTION_CHARS) {
    return fallback(
      `That description is over ${MAX_DESCRIPTION_CHARS} characters. Shorten it, or use the form below.`,
      400,
    );
  }

  const ip = clientIp(request);
  if (!allowIp(ip)) {
    return fallback("Too many plain-English tries from this network in the last hour. The form below still works.", 429);
  }

  if (!process.env.OPENAI_API_KEY) {
    return fallback("Plain-English intake is off because no model key is configured. The form below still works.", 503);
  }

  if (!canSpend()) {
    return fallback(
      "Today's model budget is used up, so intake is paused until tomorrow. The form below still works, and nothing else on the page depends on the model.",
      503,
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), INTAKE_TIMEOUT_MS);

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_INTAKE_MODEL || INTAKE_MODEL,
        temperature: 0,
        max_tokens: MAX_OUTPUT_TOKENS,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: intakeSystemPrompt() },
          { role: "user", content: intakeUserPrompt(description) },
        ],
      }),
    });

    const payload = await response.json().catch(() => null);
    recordSpend(callCostUsd(payload?.usage));

    if (!response.ok) {
      return fallback("The model call failed. The form below still works.", 502);
    }

    const text = payload?.choices?.[0]?.message?.content;
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      return fallback("The model did not return usable JSON. The form below still works.", 502);
    }

    const checked = validateIntake(parsed);
    if (!checked.ok) {
      return fallback(`${checked.error} The form below still works.`, 502);
    }

    return Response.json({
      fallback: false,
      lines: checked.lines,
      note: "Check every row before anything is priced. Fields marked guessed were not in your description.",
    });
  } catch (error) {
    const timedOut = error?.name === "AbortError";
    return fallback(
      timedOut
        ? "The model took too long. The form below still works."
        : "The model call failed. The form below still works.",
      504,
    );
  } finally {
    clearTimeout(timer);
  }
}
