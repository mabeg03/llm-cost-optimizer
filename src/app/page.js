import WorkloadEditor from "../components/WorkloadEditor.js";

export default function HomePage() {
  return (
    <>
      <header className="top">
        <p className="mark">Stackfare</p>
        <p>A free read on a model bill. Built for Meterline&apos;s hiring brief.</p>
      </header>

      <main>
        <section className="intro">
          <p className="kicker">For people who inherited an LLM invoice</p>
          <h1>See what this stack should cost.</h1>
          <p>
            Most teams pick a frontier model once and then send classification, tagging, and
            night jobs through it too. Stackfare prices that habit, then applies a cheaper model,
            cache, batch, and a small easy-share route. The 20% at the end is Meterline’s
            committed-use assumption, taken off whatever is left.
          </p>
        </section>
        <WorkloadEditor />
      </main>

      <footer>
        <p>
          No account on this page. Email comes later, and only after a savings report exists.
          Plain-English intake (the LLM step) is not wired up yet. The numbers under each row
          are deterministic. A model did not invent them.
        </p>
      </footer>
    </>
  );
}
