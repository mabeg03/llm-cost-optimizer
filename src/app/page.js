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
          <h1>See the list price of the stack you already run.</h1>
          <p>
            Most teams pick a frontier model once and then send classification, tagging, and
            night jobs through it too. Stackfare starts by pricing that habit in dollars. Cheaper
            models, prompt caching, and batch pricing come after the numbers are honest.
          </p>
        </section>
        <WorkloadEditor />
      </main>

      <footer>
        <p>
          No account on this page. Email comes later, and only after a savings report exists.
          Plain-English intake (the LLM step) is not wired up yet — the manual rows are the whole
          product today.
        </p>
      </footer>
    </>
  );
}
