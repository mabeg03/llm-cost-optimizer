import { priceDraft } from "../../../lib/list-price.js";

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

  const quote = priceDraft(body.lines);

  return Response.json({
    kind: "list-price",
    note: "List price of the models you picked. Caching, batch, cheaper models, and Meterline's discount are not in this number.",
    pricedCount: quote.pricedCount,
    lineCount: quote.lineCount,
    totalUsd: quote.totalUsd,
    rows: quote.rows.map((row) => ({
      id: row.id,
      modelName: row.modelName,
      providerName: row.providerName,
      usd: row.priced ? row.priced.usd : null,
      steppedUp: row.priced ? row.priced.steppedUp : false,
    })),
  });
}
