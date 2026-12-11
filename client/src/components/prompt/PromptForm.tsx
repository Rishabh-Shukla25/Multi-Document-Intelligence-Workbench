import type { KeyboardEvent } from "react";
import { useWorkbench } from "../../context/WorkbenchContext";

const EXAMPLES = [
  "Compare the information across all uploaded documents.",
  "Identify inconsistencies between the application form and supporting documents.",
  "Extract key dates, obligations, financial values, and missing information.",
  "Compare the financial position of the companies represented in the documents.",
  "Highlight discrepancies in names, addresses, licence details, or revenue figures.",
];

export default function PromptForm() {
  const { documents, instruction, setInstruction, analyse, loading, error } = useWorkbench();
  const readyCount = documents.filter((d) => d.status === "ready").length;
  const canAnalyse = readyCount > 0 && instruction.trim() !== "" && !loading;

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && canAnalyse) {
      e.preventDefault();
      void analyse();
    }
  };

  return (
    <section className="composer-card">
      <div className="composer-head">
        <label htmlFor="instruction">What should be analysed?</label>
        <span className="char-count">{instruction.length} / 2000</span>
      </div>

      <textarea
        id="instruction"
        rows={3}
        maxLength={2000}
        placeholder="Specify what to compare, extract, or audit across your uploaded documents..."
        value={instruction}
        onChange={(e) => setInstruction(e.target.value)}
        onKeyDown={handleKeyDown}
      />

      <div className="composer-presets">
        <span className="presets-label">Templates</span>
        <div className="examples">
          {EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              className={instruction === example ? "chip active" : "chip"}
              onClick={() => setInstruction(example)}
            >
              {example}
            </button>
          ))}
        </div>
      </div>

      <div className="composer-bar">
        <div className="composer-meta">
          {readyCount === 0 && (
            <p className="hint">Add at least one PDF, TXT, or CSV file in the left panel to begin.</p>
          )}
          {readyCount === 1 && (
            <p className="hint">
              1 document queued. Add another document to enable cross-document comparison.
            </p>
          )}
          {readyCount >= 2 && (
            <p className="hint">
              {readyCount} documents queued for independent ingestion and cross-document audit.
            </p>
          )}
        </div>

        <button type="button" className="btn-run" onClick={analyse} disabled={!canAnalyse}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <polygon points="5 3 19 12 5 21 5 3" />
          </svg>
          {loading ? "Analysing..." : "Analyse documents"}
        </button>
      </div>

      {error && (
        <p role="alert" className="stage-error">
          {error}
        </p>
      )}
    </section>
  );
}
