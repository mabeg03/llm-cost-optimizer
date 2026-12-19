import Link from "next/link";
import { decodeReport } from "../../../lib/report-id.js";
import { optimizeDraft } from "../../../lib/engine.js";
import { formatUsd } from "../../../lib/list-price.js";
import CopyLink from "../../../components/CopyLink.js";

function leverTotals(rows) {
  const totals = new Map();
  for (const row of rows) {
    for (const lever of row.levers || []) {
      totals.set(lever.id, (totals.get(lever.id) || 0) + lever.savingsUsd);
    }
  }
  return [...totals.entries()].map(([id, savingsUsd]) => ({
    id,
    label: rows.flatMap((row) => row.levers || []).find((lever) => lever.id === id)?.label || id,
    savingsUsd,
  }));
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const lines = decodeReport(id);
  if (!lines) {
    return { title: "Report not found — Stackfare" };
  }
  const report = optimizeDraft(lines);
  const savings = (report.totalUsd || 0) - (report.optimizedUsd || 0);
  const title = `Stackfare: save ${formatUsd(savings)} a month`;
  const description = `This workload costs ${formatUsd(report.totalUsd)} a month today and ${formatUsd(report.optimizedUsd)} after the levers.`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function ReportPage({ params }) {
  const { id } = await params;
  const lines = decodeReport(id);
  if (!lines) {
    return (
      <main className="report">
        <h1>That report link is not readable.</h1>
        <p>Start again from the worksheet. The link only carries the workload, and this one did not decode.</p>
        <Link href="/">Back to Stackfare</Link>
      </main>
    );
  }

  const report = optimizeDraft(lines);
  const monthlySavings = (report.totalUsd || 0) - (report.optimizedUsd || 0);
  const levers = leverTotals(report.rows);
  const peak = Math.max(...levers.map((lever) => lever.savingsUsd), 0.01);
  const quiet = monthlySavings < 50;
  const large = monthlySavings > 1000;

  return (
    <>
      <header className="top">
        <Link className="mark" href="/">
          Stackfare
        </Link>
        <CopyLink />
      </header>
      <main className="report">
        <p className="kicker">Shareable report</p>
        <h1>{quiet ? "This stack is already close to the floor." : `Save ${formatUsd(monthlySavings)} a month.`}</h1>
        <p className="lede">
          Public link. Models, volumes, and savings are here. No email and no company name.
        </p>

        <div className="headlines">
          <p>
            <span>Today</span>
            <strong>{formatUsd(report.totalUsd)}</strong>
          </p>
          <p>
            <span>After the levers</span>
            <strong>{formatUsd(report.optimizedUsd)}</strong>
          </p>
          <p>
            <span>A year of that gap</span>
            <strong>{formatUsd(report.annualSavingsUsd)}</strong>
          </p>
        </div>

        {quiet ? (
          <section className="callout">
            <h2>Not much left to cut</h2>
            <p>
              The monthly gap is under $50, or the current setup is already the cheap path that
              still meets the bar. We are not inventing a bigger number. A price-drop note is
              the useful next step, and email storage is not connected yet, so an address typed
              here would not be kept.
            </p>
          </section>
        ) : null}

        {large ? (
          <section className="callout meterline">
            <h2>This is a Meterline-sized bill</h2>
            <p>
              The gap is over $1,000 a month. The last lever on this page is a flat 20% off the
              remaining list price, which is the committed-capacity discount Meterline is
              assumed to sell. A team with a bill this size is who that discount is for.
            </p>
          </section>
        ) : null}

        <section>
          <h2>Where the cut comes from</h2>
          <ul className="bars">
            {levers.map((lever) => (
              <li key={lever.id}>
                <span>{lever.label}</span>
                <span className="bar" style={{ width: `${Math.max(4, (lever.savingsUsd / peak) * 100)}%` }} />
                <strong>{formatUsd(lever.savingsUsd)}</strong>
              </li>
            ))}
          </ul>
          <p className="checked">
            Order: cheaper model, then cache on the model you keep, then batch, then the easy
            share, then 20% off what remains. A replaced model does not also collect cache savings.
          </p>
        </section>

        <section>
          <h2>Each job</h2>
          {report.rows.map((row, index) => (
            <article className="job" key={row.id}>
              <h3>{lines[index].label || `Job ${index + 1}`}</h3>
              <p>
                {row.modelName} at {formatUsd(row.usd)} → {row.recommendedName} at{" "}
                {formatUsd(row.optimizedUsd)}. Saves {formatUsd((row.usd || 0) - (row.optimizedUsd || 0))} a
                month.
              </p>
              <p>{row.reason}</p>
              <ul>
                {(row.options || []).map((option) => (
                  <li key={option.id}>
                    {option.name}: {formatUsd(option.listUsd)} list, {option.tier}. {option.tradeoff}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </section>
      </main>
    </>
  );
}
