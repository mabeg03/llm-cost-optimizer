# Architecture

Day 1 is the worksheet and the price table. The rest of the system is drawn here so later days don't grow a second copy of the truth.

```mermaid
flowchart LR
  visitor[Visitor] --> page[Next.js page]
  page --> draft[localStorage draft]
  page --> catalog[GET /api/catalog]
  page --> quote[POST /api/quote]
  catalog --> table[src/lib/catalog.js]
  quote --> table
  quote --> listPrice[src/lib/list-price.js]
  intake[POST /api/intake - day 3] --> schema[Schema check in code]
  schema --> draft
  listPrice --> report[Results page - day 4]
  report --> share[Public URL, email stripped]
```

## Data flow, once intake exists

1. Someone pastes a sentence about their workload.
2. `POST /api/intake` calls one model with the prompt in `PROMPTS.md` and asks for JSON. The route caps the description at 2,000 characters, allows 8 tries per IP per hour, times out at 12 seconds, and stops the process once estimated spend reaches $5 for the UTC day.
3. Node validates that JSON against the same fields the form already edits. Anything inferred is flagged.
4. The person fixes the rows. Nothing is priced before that confirmation.
5. If the call times out, returns junk, or the daily cap is spent, the page says so and leaves the manual form as it is.
6. `list-price.js` prices the current model. `engine.js` then applies levers in a fixed order: cheaper model, cache on the model you keep, batch on the share that can wait, easy-share routing, and a flat 20% on the remainder. No model call in that path. Cache savings are not also computed for a model the downgrade just abandoned.

## Why this stack

Next.js gives one project for the page and the route handlers, and it deploys on Vercel without a second server to babysit. React is what the form is. The catalog and the quote are REST handlers because the browser should not be the place that decides a rate, and because the later LLM call has to stay off the client. Plain CSS is the styling constraint from the skill list used for this submission. JavaScript is on that list; TypeScript is not. See the Decisions section in `README.md`.

LLMOps, when the intake lands, means a versioned prompt, a hard input length, a timeout, a JSON schema checked in code, and a counter that stops the key at $5 in a day. The math never goes through a model. A failed intake is a product state, not an exception that blanks the page.

## What is bounded today

`POST /api/quote` rejects payloads that aren't 1–12 lines. It does no network IO beyond reading the request. There is no API key in the repo.

## At 10,000 reports a day

The draft can stay on the client until the person asks to save. Saved reports move to a database keyed by a public id, with email in a separate row so the public page can't select it by accident. Quote calculation is CPU-only and can stay in the route handler until profiling says otherwise. The intake route is the expensive one: a per-IP limit plus the global $5/day cap, and a queue if a launch spike shows up. Catalog updates are a data change in `catalog.js` plus a commit, not a redeploy of pricing logic. Open Graph images should be generated once per report and cached, not redrawn on every crawler hit.
