import { ImageResponse } from "next/og";
import { decodeReport } from "../../../lib/report-id.js";
import { optimizeDraft } from "../../../lib/engine.js";
import { formatUsd } from "../../../lib/list-price.js";

export const alt = "Stackfare savings report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }) {
  const { id } = await params;
  const lines = decodeReport(id);
  const report = lines ? optimizeDraft(lines) : null;
  const savings = report ? (report.totalUsd || 0) - (report.optimizedUsd || 0) : null;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#241c17",
          color: "#f6f1e8",
          padding: "64px",
        }}
      >
        <div style={{ fontSize: 36, letterSpacing: -1 }}>Stackfare</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 28, color: "#d8c7b6" }}>Monthly savings on this workload</div>
          <div style={{ fontSize: 96, lineHeight: 1 }}>{savings == null ? "—" : formatUsd(savings)}</div>
        </div>
        <div style={{ fontSize: 28, color: "#d8c7b6" }}>
          {report
            ? `Today ${formatUsd(report.totalUsd)} · after ${formatUsd(report.optimizedUsd)}`
            : "This report link could not be read"}
        </div>
      </div>
    ),
    size,
  );
}
