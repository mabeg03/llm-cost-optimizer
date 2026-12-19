# Stackfare

Stackfare is a free worksheet for an engineer who already pays for LLM APIs and wants to know what that workload costs, then what it would cost after a cheaper model, cache, batch, and a small easy-share route. Meterline's 20% committed-use discount is applied last, on the bill that is left.

The person using it is a founding engineer or the developer who owns the API key, not a finance team.

## Five-day split

The brief is six days. This repo is planned as five working days.

| Day | Date | What lands |
| --- | --- | --- |
| 1 | 2026-12-15 | Name, JavaScript/Next.js app, model catalog, workload form, browser draft, list-price quote API |
| 2 | 2026-12-16 | Day off |
| 3 | 2026-12-17 | Cost engine, tier table, engine tests |
| 4 | 2026-12-18 | Day off |
| 5 | 2026-12-19 | Intake, results page, share link, and Open Graph image. Leads, CI, and deploy are still open |

Customer conversations in `CUSTOMER_CONVERSATIONS.md` have to be real. They are not part of day 1 and they will not be invented.

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). `npm test` runs the list-price and cost-engine checks. `npm run lint` runs ESLint.

`OPENAI_API_KEY` is required only for plain-English intake. Put it in `.env.local`, never in the client bundle. Without it, the manual form still prices the workload. See `.env.example`. The database and email provider are not connected yet.

Deploy target is Vercel (`next build`, then the Vercel project pointed at this repo). Not deployed on day 1.

## Decisions

1. **JavaScript, not TypeScript.** The allowed stack for this submission is CSS, HTML, Git, LLMOps, Next.js, Node.js, React, REST, and Vercel. TypeScript is not on that list. The brief prefers TypeScript; this is the reason it isn't here. Shapes are checked in the quote handler and in `lineProblems` instead of by a compiler.
2. **Plain CSS, not Tailwind.** Same constraint. The worksheet is one global stylesheet.
3. **Today's bill and the optimised bill are separate fields.** `POST /api/quote` still returns the list price of the models you picked (`totalUsd`). Lever savings live on `optimizedUsd` and on each lever. A half-applied discount cannot quietly shrink "what you pay today".
4. **Missing prices stay null.** Gemini 4 batch rates and Mistral cache on the smaller models were not copied, because the pages I had in front of me didn't show a figure I trusted. The engine will treat null as "this lever does not apply," not as zero discount.
5. **DeepSeek has two current text models in the catalog.** The brief asks for three rungs per provider. Inventing a mid-tier SKU would be worse than leaving the gap visible.

## Stack

Next.js (App Router) and React in the browser. Route handlers on Node for `GET /api/catalog` and `POST /api/quote`. HTML and CSS for the page. Git for history. Vercel for the eventual deploy. LLMOps (prompt version, JSON schema, timeout, daily dollar cap) is day 3 and is the only place a model call is allowed. Cost math stays deterministic.
