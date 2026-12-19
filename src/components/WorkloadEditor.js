"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  QUALITIES,
  TASKS,
  blankLine,
  draftServerSnapshot,
  draftSnapshot,
  freshDraft,
  lineProblems,
  parseDraft,
  sampleDraft,
  saveDraft,
  subscribeDraft,
} from "../lib/draft.js";
import { formatUsd } from "../lib/list-price.js";
import { encodeReport } from "../lib/report-id.js";
import Link from "next/link";

const RUNG_LABEL = {
  flagship: "flagship",
  mid: "mid",
  small: "smallest",
};

export default function WorkloadEditor() {
  const [catalog, setCatalog] = useState(null);
  const [catalogError, setCatalogError] = useState("");
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState("");
  const storedDraft = useSyncExternalStore(subscribeDraft, draftSnapshot, draftServerSnapshot);
  const draft = useMemo(() => {
    return parseDraft(storedDraft) || parseDraft(draftServerSnapshot());
  }, [storedDraft]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/catalog", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Catalog responded ${response.status}`);
        return response.json();
      })
      .then((payload) => {
        setCatalog(payload);
        setCatalogError("");
      })
      .catch((error) => {
        if (error.name === "AbortError") return;
        setCatalogError("The model list didn't load. Refresh the page and try again.");
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (draft.review) return undefined;
    const handle = setTimeout(() => {
      fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines: draft.lines }),
      })
        .then(async (response) => {
          const payload = await response.json();
          if (!response.ok) throw new Error(payload.error || "Quote failed");
          setQuote(payload);
          setQuoteError("");
        })
        .catch((error) => {
          setQuoteError(error.message || "Couldn't price this draft.");
        });
    }, 280);
    return () => clearTimeout(handle);
  }, [draft]);

  function updateLine(id, patch) {
    saveDraft({
      version: 1,
      review: draft.review,
      lines: draft.lines.map((line) => (line.id === id ? { ...line, ...patch } : line)),
    });
  }

  function removeLine(id) {
    if (draft.lines.length === 1) return;
    saveDraft({
      version: 1,
      review: draft.review,
      lines: draft.lines.filter((line) => line.id !== id),
    });
  }

  const shownQuote = draft.review ? null : quote;
  const quoteById = new Map((shownQuote?.rows || []).map((row) => [row.id, row]));

  return (
    <section className="sheet" aria-labelledby="workload-heading">
      <div className="sheet-head">
        <div>
          <h2 id="workload-heading">What you run today</h2>
          <p className="lede">
            One row per job. A support bot and a nightly tagging run are two rows, even if they
            share a provider. This draft stays in this browser.
          </p>
        </div>
        <p className="bill" aria-live="polite">
          <span className="bill-label">{draft.review ? "Not priced yet" : "After the levers"}</span>
          <span className="bill-figure">{draft.review ? "—" : formatUsd(shownQuote?.optimizedUsd ?? null)}</span>
          <span className="bill-note">
            {draft.review
              ? "Check the guessed fields first. The bill waits until you confirm."
              : shownQuote?.totalUsd != null
                ? `Today ${formatUsd(shownQuote.totalUsd)} · ${formatUsd(shownQuote.annualSavingsUsd)} / year · ${shownQuote.pricedCount} of ${shownQuote.lineCount} rows`
                : "Finish a row to see today’s bill and the cut."}
          </span>
        </p>
      </div>

      {catalogError ? <p className="banner">{catalogError}</p> : null}
      {quoteError ? <p className="banner">{quoteError}</p> : null}
      {catalog ? (
        <p className="checked">
          Rates checked {catalog.checkedOn}. Links to each price page sit in the repo under
          PRICING_SOURCES.md.
        </p>
      ) : (
        <p className="checked">Loading the model list…</p>
      )}

      {draft.review ? (
        <div className="review">
          <p>
            These rows came from your description. Anything marked guessed was not stated, so
            fix it before you trust the bill.
          </p>
          <button
            type="button"
            className="btn primary"
            onClick={() => saveDraft({ version: 1, review: false, lines: draft.lines })}
          >
            These rows look right
          </button>
        </div>
      ) : null}

      <div className="toolbar">
        <button
          type="button"
          className="btn primary"
          onClick={() => saveDraft({ version: 1, review: draft.review, lines: [...draft.lines, blankLine()] })}
          disabled={draft.lines.length >= 12}
        >
          Add a workload
        </button>
        <button type="button" className="btn" onClick={() => saveDraft(sampleDraft())}>
          Fill the support-bot example
        </button>
        <button type="button" className="btn ghost" onClick={() => saveDraft(freshDraft())}>
          Clear draft
        </button>
      </div>

      <ol className="lines">
        {draft.lines.map((line, index) => {
          const started = Boolean(
            line.modelId ||
              line.label.trim() ||
              String(line.requestsPerMonth).trim() ||
              String(line.avgInputTokens).trim() ||
              String(line.avgOutputTokens).trim(),
          );
          const problems = started ? lineProblems(line) : [];
          const rowQuote = quoteById.get(line.id);
          const title = line.label.trim() || `Workload ${index + 1}`;
          return (
            <li key={line.id}>
              <fieldset>
                <legend>
                  <span>{title}</span>
                  {rowQuote?.usd != null ? (
                    <strong>{formatUsd(rowQuote.usd)}</strong>
                  ) : (
                    <strong className="pending">Not priced</strong>
                  )}
                </legend>

                <div className="grid">
                  <label className={guessed(line, "label") ? "span-2 guessed" : "span-2"}>
                    Name this job {guessed(line, "label") ? <em>guessed</em> : null}
                    <input
                      value={line.label}
                      onChange={(event) => updateLine(line.id, { label: event.target.value })}
                      placeholder="Support chats"
                      maxLength={80}
                    />
                  </label>

                  <label className={guessed(line, "modelId") ? "span-2 guessed" : "span-2"}>
                    Model you pay for now {guessed(line, "modelId") ? <em>guessed</em> : null}
                    <select
                      value={line.modelId}
                      onChange={(event) => updateLine(line.id, { modelId: event.target.value })}
                    >
                      <option value="">Choose a model</option>
                      {(catalog?.providers || []).map((provider) => (
                        <optgroup key={provider.id} label={provider.name}>
                          {provider.models.map((model) => (
                            <option key={model.id} value={model.id}>
                              {model.name} · {RUNG_LABEL[model.rung] || model.rung} · $
                              {model.inputPerM} in / ${model.outputPerM} out
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </label>

                  <label className={guessed(line, "requestsPerMonth") ? "guessed" : undefined}>
                    Requests / month {guessed(line, "requestsPerMonth") ? <em>guessed</em> : null}
                    <input
                      inputMode="numeric"
                      value={line.requestsPerMonth}
                      onChange={(event) => updateLine(line.id, { requestsPerMonth: event.target.value })}
                    />
                  </label>
                  <label className={guessed(line, "avgInputTokens") ? "guessed" : undefined}>
                    Avg input tokens {guessed(line, "avgInputTokens") ? <em>guessed</em> : null}
                    <input
                      inputMode="numeric"
                      value={line.avgInputTokens}
                      onChange={(event) => updateLine(line.id, { avgInputTokens: event.target.value })}
                    />
                  </label>
                  <label className={guessed(line, "avgOutputTokens") ? "guessed" : undefined}>
                    Avg output tokens {guessed(line, "avgOutputTokens") ? <em>guessed</em> : null}
                    <input
                      inputMode="numeric"
                      value={line.avgOutputTokens}
                      onChange={(event) => updateLine(line.id, { avgOutputTokens: event.target.value })}
                    />
                  </label>

                  <label className={guessed(line, "task") ? "guessed" : undefined}>
                    Task {guessed(line, "task") ? <em>guessed</em> : null}
                    <select
                      value={line.task}
                      onChange={(event) => updateLine(line.id, { task: event.target.value })}
                    >
                      {TASKS.map((task) => (
                        <option key={task.id} value={task.id}>
                          {task.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className={guessed(line, "quality") ? "span-2 guessed" : "span-2"}>
                    Quality you can live with {guessed(line, "quality") ? <em>guessed</em> : null}
                    <select
                      value={line.quality}
                      onChange={(event) => updateLine(line.id, { quality: event.target.value })}
                    >
                      {QUALITIES.map((quality) => (
                        <option key={quality.id} value={quality.id}>
                          {quality.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className={guessed(line, "prefixPercent") ? "guessed" : undefined}>
                    Repeated prefix, % {guessed(line, "prefixPercent") ? <em>guessed</em> : null}
                    <input
                      inputMode="decimal"
                      value={line.prefixPercent}
                      onChange={(event) => updateLine(line.id, { prefixPercent: event.target.value })}
                      aria-describedby={`prefix-hint-${line.id}`}
                    />
                    <small id={`prefix-hint-${line.id}`}>System prompt and shared context.</small>
                  </label>
                  <label className={guessed(line, "batchPercent") ? "guessed" : undefined}>
                    Can wait up to 24h, % {guessed(line, "batchPercent") ? <em>guessed</em> : null}
                    <input
                      inputMode="decimal"
                      value={line.batchPercent}
                      onChange={(event) => updateLine(line.id, { batchPercent: event.target.value })}
                      aria-describedby={`batch-hint-${line.id}`}
                    />
                    <small id={`batch-hint-${line.id}`}>Share that can use batch pricing.</small>
                  </label>
                </div>

                {rowQuote?.steppedUp ? (
                  <p className="hint">
                    This prompt length crosses Haiku&apos;s 100k cutoff, so the higher rate is what
                    got quoted.
                  </p>
                ) : null}

                {problems.length > 0 ? (
                  <ul className="problems">
                    {problems.map((problem) => (
                      <li key={problem}>{problem}</li>
                    ))}
                  </ul>
                ) : null}

                {rowQuote?.reason ? (
                  <div className="lever-note">
                    <p>{rowQuote.reason}</p>
                    <ul>
                      {(rowQuote.levers || [])
                        .filter((item) => item.savingsUsd > 0)
                        .map((item) => (
                          <li key={item.id}>
                            {item.label}: {formatUsd(item.savingsUsd)}. {item.detail}
                          </li>
                        ))}
                    </ul>
                    {rowQuote.options?.length ? (
                      <p className="options">
                        Cheapest three that meet the bar:{" "}
                        {rowQuote.options
                          .map((option) => `${option.name} (${option.tier}, ${formatUsd(option.listUsd)})`)
                          .join("; ")}
                        .
                      </p>
                    ) : null}
                  </div>
                ) : null}

                <div className="row-actions">
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => removeLine(line.id)}
                    disabled={draft.lines.length === 1}
                  >
                    Remove this row
                  </button>
                </div>
              </fieldset>
            </li>
          );
        })}
      </ol>

      {!draft.review && shownQuote?.pricedCount === shownQuote?.lineCount && shownQuote?.lineCount > 0 ? (
        <p className="report-link">
          <Link className="btn primary" href={`/r/${encodeReport(draft.lines)}`}>
            Open the shareable report
          </Link>
        </p>
      ) : null}
    </section>
  );
}

function guessed(line, field) {
  return Array.isArray(line.inferred) && line.inferred.includes(field);
}
