# Model tiers

Tiers are per task. A model can be frontier at chat and still the wrong thing to recommend for a bulk classifier, or the other way around. The catalog field `rung` is only the provider's price family. It is not used as a quality tier.

Scores below are the Artificial Analysis Intelligence Index, best published run, read on 2026-12-17 from [Benchmark Almanac's copy of the index](https://www.benchmarkalmanac.com/benchmarks/artificial-analysis-intelligence-index/) (their read date 2026-12-15) and checked against [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models). Coding notes also use [FrontierCode-AA 2.0](https://artificialanalysis.ai/articles/gpt-6-3-astra-new-number-two-intelligence), where Claude Fable 5.2 leads at 50.2% and GPT-6.3 Astra is one point behind.

## Bands

- **Frontier.** Index about 59 or higher, in the cluster that is actually fighting for first. Floor when the user says "must stay frontier".
- **Capable.** Index about 50 to 58. Floor when the user says "good enough is fine", including for code and agent work.
- **Works.** Good enough for the easy shape of a task, not for the whole job. Floor when the user says "cheapest that works". Agentic work has no "works" band on purpose.
- **Unrated.** In the price catalog so a visitor can cost what they already run. The engine will not recommend a switch *to* these.

## Placements

| Model | Index | Chat / RAG | Summarisation | Classification | Code | Agentic |
| --- | --- | --- | --- | --- | --- | --- |
| Claude Fable 5.2 | 65 | frontier | frontier | frontier | frontier | frontier |
| GPT-6.3 Astra | 64 | frontier | frontier | frontier | frontier | frontier |
| Gemini 4 Carbon | 60 | frontier | frontier | frontier | frontier | frontier |
| Claude Sonnet 5.5 | 55 | capable | capable | capable | capable | capable |
| Gemini 4 Hydrogen | 54 | capable | capable | capable | capable | capable |
| DeepSeek V4 Flash | 41 (V4.1 Flash 1214) | works | works | works | works | not recommended |
| Claude Haiku 5.5 | 37 | works | works | works | works | not recommended |
| GPT-6 Luna | 28 | works | works | works | not recommended | not recommended |
| Mistral Large 4 | 26 | works | works | works | not recommended | not recommended |
| DeepSeek V4 Pro | 23 (0813 snapshot) | works | works | works | not recommended | not recommended |
| Gemini 3.5 Flash-Lite | 12 | not recommended | not recommended | works | not recommended | not recommended |
| Mistral Small 4 | 4 | unrated | unrated | unrated | unrated | unrated |
| Ministral 3 3B | no row | unrated | unrated | unrated | unrated | unrated |
| Llama 3.3 70B, Llama 4 Scout, Llama 3.1 8B on Groq | no row on this index | unrated | unrated | unrated | unrated | unrated |

## Judgment calls

DeepSeek's newer flash snapshot (41) beats the only V4 Pro row I could find, which is the August 0813 snapshot at 23. Provider marketing still calls Pro the flagship. The engine follows the score: Pro is "works", flash is "works" and is the one allowed near code. If a newer Pro score lands above flash, this table should move.

Mistral Large 4 is priced as a flagship and scores 26. Recommending it as frontier would be the price page talking, not the benchmark. Mistral Small 4 scores 4, so it stays unrated rather than "cheap but fine".

Gemini 3.5 Flash-Lite scores 12. Google describes it as a cost model for simple data processing, so it is allowed for classification only. It is not allowed to summarise or answer from retrieved context.

Agentic and code do not get the weakest "works" models. A 40% "easy share" on a multi-step agent is how a calculator invents savings the user will give back in retries. For those tasks, "cheapest that works" still means the capable band. Haiku and DeepSeek flash are allowed for code because they clear the mid-30s and flash is priced as a bulk model, but they are not allowed to run an agent.

Llama on Groq is a real hosted open-weight option and its prices are in the catalog. It is missing from the index I used, so the engine will price a stack that is already on Llama and will not switch someone else onto it.

Chat preference is a different board. On the [Text Arena](https://arena.ai/leaderboard/chat/text) read 2026-12-15, GPT-6.3 Astra leads and Gemini 4 Carbon is second, with Fable close behind. That agrees with the frontier cluster above. It does not rescue the small models.
