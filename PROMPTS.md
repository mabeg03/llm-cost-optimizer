# Prompts

The only model call in Stackfare is plain-English intake. Cost, tiers, and the report are ordinary code. The model never sees a price and is never asked what to recommend.

## System prompt

The live text is built in `src/lib/intake-prompt.js`, because the catalog ids have to stay in sync with `src/lib/catalog.js`. The instructions are:

- Return JSON only.
- One line per distinct job.
- `modelId` must be a catalog id, or empty if the user did not name a model.
- `task` is one of chat, classification, summarisation, code, rag, agentic.
- `quality` is frontier, good-enough, or cheapest. If the user did not say, use good-enough and mark it inferred.
- Token counts, prefix share, and batch share are guesses unless the user stated them. Every guess goes in `inferred`.
- Do not calculate cost. Do not recommend a cheaper model.

The user message is just:

```
Workload description:
<the text they typed>
```

## Output schema

Checked in `validateIntake` in `src/lib/intake-schema.js`, not by trusting the model:

- `lines` is an array of 1 to 12 objects
- `label` and `modelGuess` are strings
- `task` and `quality` are in the lists above
- `requestsPerMonth`, `avgInputTokens`, `avgOutputTokens` are numbers >= 0
- `prefixPercent` and `batchPercent` are numbers from 0 to 100
- `modelId`, if present, must be in the catalog
- `inferred` may only name known fields

A reply that fails this check is thrown away. The page says so and leaves the manual form in place.

## Why it is written this way

The expensive mistake is a confident wrong token count that goes straight into a dollar figure. So the model is not allowed to price anything, and the rows are not priced until the person presses "These rows look right". Guessed fields are marked on the form.

Temperature is 0. The response format is a JSON object. The call times out at 12 seconds. The description is capped at 2,000 characters.

## What did not work

Asking the model to "estimate the monthly bill" mixed its arithmetic with ours, and the two disagreed on cache. That instruction is gone.

Asking for a free-text summary and then parsing it with regular expressions broke on "about 40k chats" versus "40,000". JSON with a schema check replaced that.

Letting the quote run as soon as the rows appeared meant a guessed token count became a headline before anyone looked at it. The review flag exists because of that.
