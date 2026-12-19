"use client";

import { useState } from "react";
import { saveDraft } from "../lib/draft.js";

const EXAMPLE =
  "We run a support bot on GPT-6.3 Astra, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.";

export default function IntakePanel() {
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function readDescription() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
      });
      const payload = await response.json();
      if (!response.ok || payload.fallback) {
        setMessage(payload.message || "Could not read that. Use the form below.");
        return;
      }
      saveDraft({ version: 1, review: true, lines: payload.lines });
      setMessage(payload.note);
    } catch {
      setMessage("Could not reach the intake service. Use the form below.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="intake" aria-labelledby="intake-heading">
      <h2 id="intake-heading">Or describe it in your own words</h2>
      <p className="lede">
        Token counts are the hard part. Paste a sentence. A model turns it into rows, and you
        edit those rows before any price is shown. If that call fails, the form underneath still
        works.
      </p>
      <label>
        What do you run?
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={2000}
          rows={4}
          placeholder={EXAMPLE}
        />
      </label>
      <div className="toolbar">
        <button type="button" className="btn primary" onClick={readDescription} disabled={busy}>
          {busy ? "Reading…" : "Turn this into rows"}
        </button>
        <button type="button" className="btn" onClick={() => setDescription(EXAMPLE)}>
          Use the support-bot sentence
        </button>
      </div>
      <p className="checked">{description.length} / 2000</p>
      {message ? <p className="banner" role="status">{message}</p> : null}
    </section>
  );
}
