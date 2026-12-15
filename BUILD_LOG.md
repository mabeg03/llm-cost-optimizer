# Build log

## Day 1 — 2026-12-15

**Hours worked:** 4

**Shipped today:** Named the tool Stackfare. Next.js app in JavaScript with plain CSS, because the allowed stack is CSS, HTML, Git, LLMOps, Next.js, Node.js, React, REST, and Vercel. Model catalog for OpenAI, Anthropic, Google, Mistral, DeepSeek, and Llama on Groq. Multi-row workload form. Draft saved in localStorage. `GET /api/catalog` and `POST /api/quote` for list price only. Tests around the price function and the form rules.

**Learned:** Claude cache-hit multipliers are not one number. Fable 5.2 is 0.025× and Sonnet 5.5 is 0.05×, so the catalog stores dollars, not a shared 0.1×. Haiku 5.5 gets more expensive after 100k prompt tokens. Gemini 4 Carbon's cache is implicit only. DeepSeek's half-price window is off-peak, which is not the same lever as batch.

**Stuck on:** Gemini 4 batch prices sit on a tab I didn't copy, so those fields are null. DeepSeek's public list I was willing to use has two text models, and the brief wants three rungs. Mistral's smaller models show no cached-input price.

**Tomorrow:** Deterministic cost engine. Apply downgrade, then cache, then batch, then routing, then the flat 20% Meterline discount, and test that a replaced model does not also collect cache savings.
