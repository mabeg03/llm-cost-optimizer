import { optimizeDraft } from "../../../lib/engine.js";

const MAX_LINES = 12;

// List-price quote. Levers do not belong in this handler.
// When they show up, they'll be a different response shape so an old client
// can't mistake a partial bill for the optimised one.

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "That body wasn't JSON." }, { status: 400 });
  }

  if (!body || !Array.isArray(body.lines) || body.lines.length === 0 || body.lines.length > MAX_LINES) {
    return Response.json(
      { error: `Send 1 to ${MAX_LINES} workload lines.` },
      { status: 400 },
    );
  }

  const quote = optimizeDraft(body.lines);

  return Response.json({
    kind: "optimized",
    note: "List price first. Then a cheaper model, cache, batch, and an easy-share route, in that order. Meterline's 20% comes off whatever is left.",
    leverOrder: quote.leverOrder,
    pricedCount: quote.pricedCount,
    lineCount: quote.lineCount,
    totalUsd: quote.totalUsd,
    optimizedUsd: quote.optimizedUsd,
    annualSavingsUsd: quote.annualSavingsUsd,
    rows: quote.rows.map((row) => ({
      id: row.id,
      modelName: row.modelName,
      providerName: row.providerName,
      usd: row.usd,
      steppedUp: row.steppedUp || false,
      optimizedUsd: row.optimizedUsd,
      annualSavingsUsd: row.annualSavingsUsd,
      recommendedName: row.recommendedName || null,
      recommendedTier: row.recommendedTier || null,
      reason: row.reason || null,
      levers: (row.levers || []).map((item) => ({
        id: item.id,
        label: item.label,
        savingsUsd: item.savingsUsd,
        detail: item.detail,
      })),
      options: row.options || [],
    })),
  });
}
