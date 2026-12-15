# Stackfare

Stackfare is a free worksheet for an engineer who already pays for LLM APIs and wants the list price of that workload before anyone talks about "optimisation." It is the first slice of a Meterline lead-gen tool: several workload rows, current models from six hosts, and a monthly list-price total. Savings levers are not in this build yet.

The person using it is a founding engineer or the developer who owns the API key, not a finance team.

## Five-day split

The brief is six days. This repo is planned as five working days.

| Day | Date | What lands |
| --- | --- | --- |
| 1 | 2026-12-15 | Name, JavaScript/Next.js app, model catalog, workload form, browser draft, list-price quote API |
| 2 | next | Cost engine: downgrade, cache, batch, routing, 20% committed discount, without double-counting. Tests. `MODEL_TIERS.md` |
| 3 | next | Plain-English intake through a server route, schema check, fallback to this form, spend cap. `PROMPTS.md` |
| 4 | next | Results page, lever chart, public report URL, Open Graph image |
| 5 | next | Email capture, storage, transactional mail, GitHub Actions, Lighthouse, deploy on Vercel, the writing deliverables that need a real product |

Customer conversations in `CUSTOMER_CONVERSATIONS.md` have to be real. They are not part of day 1 and they will not be invented.

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). `npm test` runs the list-price checks. `npm run lint` runs ESLint.

No environment variables yet. The LLM key, database, and email provider show up on days 3 and 5, and they stay on the server.

Deploy target is Vercel (`next build`, then the Vercel project pointed at this repo). Not deployed on day 1.

## Decisions

1. **JavaScript, not TypeScript.** The allowed stack for this submission is CSS, HTML, Git, LLMOps, Next.js, Node.js, React, REST, and Vercel. TypeScript is not on that list. The brief prefers TypeScript; this is the reason it isn't here. Shapes are checked in the quote handler and in `lineProblems` instead of by a compiler.
2. **Plain CSS, not Tailwind.** Same constraint. The worksheet is one global stylesheet.
3. **List price is its own endpoint.** `POST /api/quote` prices the current models only. Later levers will not be folded into this response, so a half-finished engine can't quietly shrink the "what you pay today" number.
4. **Missing prices stay null.** Gemini 4 batch rates and Mistral cache on the smaller models were not copied, because the pages I had in front of me didn't show a figure I trusted. The engine will treat null as "this lever does not apply," not as zero discount.
5. **DeepSeek has two current text models in the catalog.** The brief asks for three rungs per provider. Inventing a mid-tier SKU would be worse than leaving the gap visible.

## Stack

Next.js (App Router) and React in the browser. Route handlers on Node for `GET /api/catalog` and `POST /api/quote`. HTML and CSS for the page. Git for history. Vercel for the eventual deploy. LLMOps (prompt version, JSON schema, timeout, daily dollar cap) is day 3 and is the only place a model call is allowed. Cost math stays deterministic.
