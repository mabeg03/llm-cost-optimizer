# Pricing sources

USD per 1M tokens. Checked 2026-12-15 unless a line says otherwise. Null in `src/lib/catalog.js` means the figure was not entered, not that the price is zero.

Standard list rate is what `POST /api/quote` uses. Batch, cache, and DeepSeek off-peak are stored for the day-2 engine and are not subtracted yet.

## OpenAI

Source: https://developers.openai.com/api/docs/pricing — checked 2026-12-15

- gpt-6.3-astra: input $8 / output $40 per 1M tokens. Cached input $0.40. 30-minute cache write $10. Batch input $4 / output $20.
- gpt-6.2-sol: input $2 / output $10. Cached input $0.10. 30-minute cache write $2.50. Batch input $1 / output $5.
- gpt-6-luna: input $0.10 / output $0.50. Cached input $0.01. 30-minute cache write $0.125. Batch input $0.05 / output $0.25.

## Anthropic

Source: https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-15

Batch is 50% of standard, from https://platform.claude.com/docs/en/build-with-claude/batch-processing — checked 2026-12-15

- claude-fable-5-2: input $8 / output $40. 5-minute cache write $10. Cache hit $0.20 (the docs price this hit at 0.025×, not 0.1×). Batch input $4 / output $20.
- claude-sonnet-5-5: input $2 / output $10. 5-minute cache write $2.50. Cache hit $0.10 (0.05× on this model). Batch input $1 / output $5.
- claude-haiku-5-5: input $0.10 / output $0.50 up to 100k prompt tokens, then input $0.50 / output $2.50. Cache hit $0.01 below that cutoff and $0.05 above it. 5-minute cache write $0.125 on the short rate. Batch input $0.05 / output $0.25 on the short rate.

## Google

Source: https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-15

- gemini-4-carbon: input $4 / output $20. Context cache read $0.20, implicit only. Batch rates not entered.
- gemini-4-hydrogen: input $1.50 / output $7.50. Context cache read $0.075, implicit only. Batch rates not entered.
- gemini-3.5-flash-lite: input $0.30 / output $2.50. Cache read $0.03. Batch input $0.15 / output $1.25, from the model pricing table echoed on https://models.litellm.ai/models/gemini-3.5-flash-lite — checked 2026-12-15. Re-read Google's own Batch tab before the engine trusts it.

## Mistral

Source: https://docs.mistral.ai/llms/inference/pricing/llms.txt — checked 2026-12-15

- mistral-large-4: input $0.70 / output $2.10. Cached input $0.07.
- mistral-small-4: input $0.15 / output $0.60. Cached input not published in that table.
- ministral-3-3b: input $0.10 / output $0.10. Cached input not published.

Batch was described elsewhere as 50% off. It is not in the catalog until that sentence is on the pricing page in front of me.

## DeepSeek

Peak and off-peak rates below are the ones in effect since 16 Aug 2026, as read from DeepSeek's pricing and recorded in a provider roundup on 2026-12-05: https://goingstellar.ro/research/llm-api-prices-per-million-tokens-december-2026-openai-anthropic-gemini-mistral-xai-deepseek/

Official page to re-open before day 2 relies on these: https://api-docs.deepseek.com/quick_start/pricing

- deepseek-v4-pro, peak: cache-miss input $1.32 / output $3.96 / cache hit $0.044. Off-peak is half.
- deepseek-v4-flash, peak: cache-miss input $0.30 / output $1.20 / cache hit $0.006. Off-peak is half.

The quote uses peak. Off-peak is not treated as batch. There is no third current text model in this table.

## Groq

Source: https://home.cloud.groq.io/pricing — checked 2026-12-15

Hosted open-weight models. No cache or batch column was on the table I copied.

- llama-3.3-70b: input $0.59 / output $0.79
- llama-4-scout: input $0.11 / output $0.34
- llama-3.1-8b-instant: input $0.05 / output $0.08
