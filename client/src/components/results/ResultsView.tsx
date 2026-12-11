import { useState } from "react";
import { useWorkbench } from "../../context/WorkbenchContext";
import type { Finding } from "../../types";
import { createSampleDocuments } from "../../utils/sampleDocuments";
import ComparisonMatrix from "./ComparisonMatrix";
import CopyButton from "./CopyButton";
import FindingsTable from "./FindingsTable";
import SourceBadge from "./SourceBadge";
import StatsBar from "./StatsBar";

const SECTIONS: Record<Finding["category"], string> = {
  summary: "Consolidated summary",
  comparison: "Comparison",
  discrepancy: "Discrepancies",
  missing: "Missing information",
  keyValue: "Key values",
};
const CATEGORIES = Object.keys(SECTIONS) as Finding["category"][];

export default function ResultsView() {
  const { result, loading, activeHistoryDocNames, addFiles, setInstruction } = useWorkbench();
  const [showTable, setShowTable] = useState(false);
  const [filter, setFilter] = useState<Finding["category"] | "all">("all");

  const startDemo = (prompt: string) => {
    addFiles(createSampleDocuments());
    setInstruction(prompt);
  };

  if (loading) {
    return (
      <section className="surface-card state-card" aria-live="polite">
        <div className="spinner" aria-hidden="true" />
        <h2>Analysing document boundaries…</h2>
        <p className="hint">
          Ingesting source files, aligning entities, and attaching provenance quotes.
        </p>
      </section>
    );
  }

  if (!result) {
    return (
      <section className="surface-card empty-canvas">
        <div className="empty-canvas-head">
          <div className="empty-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="3" y="3" width="7" height="9" rx="1.5" />
              <rect x="14" y="3" width="7" height="9" rx="1.5" />
              <path d="M3 16h18" />
              <path d="M3 20h12" />
            </svg>
          </div>
          <div>
            <h2>No analysis run yet</h2>
            <p className="hint">
              Upload multiple documents from the left panel or launch a preset scenario using synthetic company records.
            </p>
          </div>
        </div>

        <div className="scenario-grid">
          <button
            type="button"
            className="scenario-card"
            onClick={() =>
              startDemo("Identify inconsistencies between the application form and supporting documents.")
            }
          >
            <span className="scenario-title">Application vs. Supporting Filings</span>
            <span className="scenario-desc">
              Detect mismatched revenue, legal name variations, and address discrepancies across 3 files.
            </span>
          </button>

          <button
            type="button"
            className="scenario-card"
            onClick={() =>
              startDemo("Extract key dates, obligations, financial values, and missing information.")
            }
          >
            <span className="scenario-title">Financial &amp; Compliance Extraction</span>
            <span className="scenario-desc">
              Pull licence expiry dates, registration IDs, and missing audit disclosures with citations.
            </span>
          </button>
        </div>
      </section>
    );
  }

  if (result.findings.length === 0) {
    return (
      <section className="surface-card state-card">
        <h2>No findings matched</h2>
        <p className="hint">Try a more specific instruction or upload additional documents.</p>
      </section>
    );
  }

  const available = CATEGORIES.filter((c) => result.findings.some((f) => f.category === c));
  const active = filter !== "all" && available.includes(filter) ? filter : "all";
  const shown = result.findings.filter((f) => active === "all" || f.category === active);

  const cards = available.map((category) => {
    const items = shown.filter((f) => f.category === category);
    if (items.length === 0) return null;
    return (
      <div key={category} className="finding-group">
        <h2 className="section-heading">{SECTIONS[category]}</h2>
        {items.map((f) => (
          <article key={f.id} className={`finding ${f.kind} cat-${f.category}`}>
            <div className="finding-top">
              <h3>{f.title}</h3>
              <span className={`kind-pill ${f.kind}`}>
                {f.kind === "fact" ? "Extracted fact" : "AI interpretation"}
              </span>
            </div>
            <p className="finding-detail">{f.detail}</p>
            <div className="finding-sources">
              {f.sources.map((source, i) => (
                <SourceBadge key={`${source.documentId}-${i}`} source={source} />
              ))}
            </div>
          </article>
        ))}
      </div>
    );
  });

  return (
    <section className="results">
      {activeHistoryDocNames && (
        <p className="stage-notice">
          Viewing historical snapshot for: {activeHistoryDocNames.join(", ")}
        </p>
      )}

      <StatsBar findings={result.findings} />

      {result.documentSummaries && result.documentSummaries.length > 0 && (
        <section className="surface-card" aria-label="Per-document insights">
          <div className="surface-head">
            <div>
              <h2>Individual document ingestion</h2>
              <p className="surface-caption">Boundary-preserved summary for each uploaded file</p>
            </div>
            <span className="count-pill">{result.documentSummaries.length} files</span>
          </div>
          <div className="doc-summary-grid">
            {result.documentSummaries.map((doc) => (
              <article key={doc.documentId} className="doc-summary-card">
                <div className="doc-summary-head">
                  <h3>{doc.fileName}</h3>
                  {doc.charCount !== undefined && (
                    <span className="count-pill">{doc.charCount.toLocaleString()} chars</span>
                  )}
                </div>
                <p>{doc.summary}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {result.comparisonRows && result.comparisonRows.length > 0 && (
        <ComparisonMatrix
          rows={result.comparisonRows}
          documentSummaries={result.documentSummaries}
        />
      )}

      <div className="surface-card">
        <div className="results-controls">
          <div className="toolbar filter-bar">
            {(["all", ...available] as const).map((c) => (
              <button
                key={c}
                type="button"
                className="filter-pill"
                aria-pressed={active === c}
                onClick={() => setFilter(c)}
              >
                {c === "all" ? "All findings" : SECTIONS[c]}
              </button>
            ))}
          </div>

          <div className="toolbar action-bar">
            <button
              type="button"
              className="btn-outline"
              onClick={() => setShowTable(!showTable)}
            >
              {showTable ? "Show cards" : "Show findings table"}
            </button>
            <CopyButton
              key={`${result.id}-${active}`}
              findings={shown}
              comparisonRows={result.comparisonRows}
            />
          </div>
        </div>

        {showTable ? <FindingsTable findings={shown} /> : cards}
      </div>
    </section>
  );
}
