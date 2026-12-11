import type { KeyboardEvent } from "react";
import { MIN_INSTRUCTION_CHARS } from "../../api/workbenchApi";
import { useWorkbench } from "../../context/WorkbenchContext";

const EXAMPLES = [
  "Compare the information across all uploaded documents.",
  "Identify inconsistencies between the application form and supporting documents.",
  "Extract key dates, obligations, financial values, and missing information.",
  "Compare the financial position of the companies represented in the documents.",
  "Highlight discrepancies in names, addresses, licence details, or revenue figures.",
];

export default function PromptForm() {
  const {
    documents,
    instruction,
    setInstruction,
    analyse,
    loading,
    uploading,
    error,
  } = useWorkbench();
  const uploadedCount = documents.filter((d) => d.status === "uploaded").length;
  const queuedCount = documents.filter((d) => d.status === "queued").length;
  const canAnalyse =
    uploadedCount > 0 &&
    instruction.trim().length >= MIN_INSTRUCTION_CHARS &&
    !loading &&
    !uploading;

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
          {uploadedCount === 0 && (
            <p className="hint">
              {queuedCount > 0
                ? `Upload your ${queuedCount} queued ${queuedCount === 1 ? "document" : "documents"} first, then run the analysis.`
                : "Add PDF, TXT or CSV files in the left panel and upload them to begin."}
            </p>
          )}
          {uploadedCount === 1 && (
            <p className="hint">
              1 document uploaded. Upload another to enable cross-document
              comparison.
            </p>
          )}
          {uploadedCount >= 2 && (
            <p className="hint">
              {uploadedCount} documents uploaded and ready for analysis.
              {queuedCount > 0
                ? ` ${queuedCount} more still need uploading.`
                : ""}
            </p>
          )}
        </div>

        <button
          type="button"
          className="btn-run"
          onClick={() => void analyse()}
          disabled={!canAnalyse}
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            aria-hidden="true"
          >
            <polygon points="5 3 19 12 5 21 5 3" />
          </svg>
          {loading ? "Running analysis..." : "Run analysis"}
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
