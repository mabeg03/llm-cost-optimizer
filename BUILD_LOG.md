# Build log

## Day 1 — 2026-12-15

**Hours worked:** 4

**Shipped today:** Named the tool Stackfare. Next.js app in JavaScript with plain CSS, because the allowed stack is CSS, HTML, Git, LLMOps, Next.js, Node.js, React, REST, and Vercel. Model catalog for OpenAI, Anthropic, Google, Mistral, DeepSeek, and Llama on Groq. Multi-row workload form. Draft saved in localStorage. `GET /api/catalog` and `POST /api/quote` for list price only. Tests around the price function and the form rules.

**Learned:** Claude cache-hit multipliers are not one number. Fable 5.2 is 0.025× and Sonnet 5.5 is 0.05×, so the catalog stores dollars, not a shared 0.1×. Haiku 5.5 gets more expensive after 100k prompt tokens. Gemini 4 Carbon's cache is implicit only. DeepSeek's half-price window is off-peak, which is not the same lever as batch.

**Stuck on:** Gemini 4 batch prices sit on a tab I didn't copy, so those fields are null. DeepSeek's public list I was willing to use has two text models, and the brief wants three rungs. Mistral's smaller models show no cached-input price.

**Tomorrow:** Deterministic cost engine. Apply downgrade, then cache, then batch, then routing, then the flat 20% Meterline discount, and test that a replaced model does not also collect cache savings.

## Day 2 — 2026-12-16

**Hours worked:** 0

**Shipped today:** Nothing.

**Learned:** Nothing new.

**Stuck on:** Did not open the project.

**Tomorrow:** The cost engine, if the day is actually free.

## Day 3 — 2026-12-17

**Hours worked:** 5

**Shipped today:** Deterministic cost engine in `src/lib/engine.js`. Order is cheaper model, then cache on that model, then batch on the share that can wait, then an easy-share route, then 20% off what remains. `MODEL_TIERS.md` places each model per task from the Artificial Analysis index. The quote API and the worksheet now show today's bill, the bill after levers, and a one-line reason per row. Eight engine tests, including one that fails if cache savings are also taken on the model you just replaced.

**Learned:** A provider's "flagship" label is a price family. Mistral Large 4 scores 26 on the same index where Haiku 5.5 scores 37, so recommending it as a quality upgrade would be the marketing page talking. DeepSeek's flash snapshot also outscores the only V4 Pro row I could find. Cache writes at low volume can cost more than they save, so a quiet workload books zero cache savings instead of a made-up discount.

**Stuck on:** Llama on Groq is still unrated. It is not on the index I used, and I did not want to invent a tier from a model card. Gemini 4 batch rates are still null, so those models get no batch savings.

**Tomorrow:** Plain-English intake. One server call, schema check in code, and the manual form when the call fails.

## Day 4 — 2026-12-18

**Hours worked:** 0

**Shipped today:** Nothing.

**Learned:** Nothing new.

**Stuck on:** Did not open the project.

**Tomorrow:** Intake and the shareable report, if the day is free.

## Day 5 — 2026-12-19

**Hours worked:** 7

**Shipped today:** Plain-English intake and the results page, done as one day's work. `POST /api/intake` sends the description to GPT-6 Luna, checks the JSON in code, and marks guessed fields. The bill stays hidden until the rows are confirmed. A failed call, a timeout, a missing key, or the daily cap falls back to the manual form. Each confirmed workload gets a public `/r/...` link with no email in it, a lever chart, the top three models, and an Open Graph image of the monthly savings. `PROMPTS.md` has the prompt and the schema.

**Learned:** Pricing the guessed rows immediately made a made-up token count look like a result. The review step is the fix. A share link can carry the workload itself, so the public page does not need a database before email storage exists.

**Stuck on:** The $5 daily cap and the per-IP limit live in process memory. A restart clears them, and two server instances do not share the counter. The per-call ceiling is under a cent, which limits the damage, but it is not the same as a shared hard cap. Email is still not stored. Gemini batch prices are still null.

**Tomorrow:** Lead capture with a real store, CI, and a deploy, if those are the remaining pieces.
