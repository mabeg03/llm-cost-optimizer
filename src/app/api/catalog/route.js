import { publicCatalog } from "../../../lib/catalog.js";

// Prices change. This response is a snapshot the form reads,
// so the page and the tests share one table instead of two.

export function GET() {
  return Response.json(publicCatalog(), {
    headers: {
      "Cache-Control": "public, max-age=3600",
    },
  });
}
