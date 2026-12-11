import type { ComparisonRow, DocumentSummary } from "../../types";
import SourceBadge from "./SourceBadge";

type Props = {
  rows: ComparisonRow[];
  documentSummaries?: DocumentSummary[];
};

const STATUS_LABEL: Record<ComparisonRow["status"], string> = {
  match: "Match",
  discrepancy: "Discrepancy",
  missing: "Missing",
};

function StatusIcon({ status }: { status: ComparisonRow["status"] }) {
  if (status === "match") {
    return (
      <svg
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        aria-hidden="true"
      >
        <polyline points="20 6 9 17 4 12" />
      </svg>
    );
  }
  if (status === "discrepancy") {
    return (
      <svg
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        aria-hidden="true"
      >
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
    );
  }
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <line x1="9" y1="12" x2="15" y2="12" />
    </svg>
  );
}

export default function ComparisonMatrix({ rows, documentSummaries }: Props) {
  if (rows.length === 0) return null;

  const docColumns: { id: string; name: string }[] =
    documentSummaries && documentSummaries.length > 0
      ? documentSummaries.map((d) => ({ id: d.documentId, name: d.fileName }))
      : Array.from(new Set(rows.flatMap((r) => Object.keys(r.values)))).map(
          (id) => ({
            id,
            name:
              rows
                .find((r) => r.sources.some((s) => s.documentId === id))
                ?.sources.find((s) => s.documentId === id)?.fileName ?? id,
          }),
        );

  return (
    <section
      className="surface-card comparison-section"
      aria-label="Structured comparison table"
    >
      <div className="surface-head">
        <div>
          <h2>Structured comparison table</h2>
          <p className="surface-caption">
            Field-by-field alignment across uploaded documents
          </p>
        </div>
        <span className="count-pill">{rows.length} fields</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Attribute</th>
              {docColumns.map((col) => (
                <th key={col.id}>{col.name}</th>
              ))}
              <th>Status</th>
              <th>Type</th>
              <th>Sources</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="attr-cell">{row.attribute}</td>
                {docColumns.map((col) => {
                  const value = row.values[col.id] ?? "—";
                  const isMissing = value === "Missing";
                  return (
                    <td
                      key={col.id}
                      className={isMissing ? "muted-cell" : undefined}
                    >
                      {value}
                    </td>
                  );
                })}
                <td>
                  <span className={`badge status-${row.status}`}>
                    <StatusIcon status={row.status} />
                    {STATUS_LABEL[row.status]}
                  </span>
                </td>
                <td>
                  <span className={`kind-pill ${row.kind}`}>
                    {row.kind === "fact"
                      ? "Extracted fact"
                      : "AI interpretation"}
                  </span>
                </td>
                <td>
                  {row.sources.map((source, i) => (
                    <SourceBadge
                      key={`${source.documentId}-${i}`}
                      source={source}
                    />
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
