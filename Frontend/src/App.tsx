import HistoryList from "./components/history/HistoryList";
import PromptForm from "./components/prompt/PromptForm";
import ResultsView from "./components/results/ResultsView";
import DocumentList from "./components/upload/DocumentList";
import UploadZone from "./components/upload/UploadZone";
import { useWorkbench } from "./context/WorkbenchContext";

export default function App() {
  const { documents } = useWorkbench();
  const uploadedCount = documents.filter((d) => d.status === "uploaded").length;
  const queuedCount = documents.filter((d) => d.status === "queued").length;

  return (
    <div className="workbench-shell">
      <aside className="rail">
        <div className="rail-brand">
          <div className="rail-logo" aria-hidden="true">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="8" y1="13" x2="16" y2="13" />
              <line x1="8" y1="17" x2="13" y2="17" />
            </svg>
          </div>
          <div>
            <h1>Multi-Document Intelligence Workbench</h1>
            <span className="rail-subtitle">
              Document Ingestion &amp; Audit
            </span>
          </div>
        </div>

        <div className="rail-section">
          <div className="rail-section-head">
            <h2>Source Documents</h2>
            <span className="rail-tag">PDF · TXT · CSV</span>
          </div>
          <UploadZone />
          <DocumentList />
        </div>

        <HistoryList />
      </aside>

      <div className="main-stage">
        <header className="stage-header">
          <div className="stage-title-group">
            <span className="stage-kicker">Workspace</span>
            <span className="stage-sep">/</span>
            <span className="stage-name">Cross-Document Analysis</span>
          </div>
          <div className="stage-status">
            <span className="status-pill">
              <span className="dot dot-green" aria-hidden="true" />
              {uploadedCount} uploaded
            </span>
            {queuedCount > 0 && (
              <span className="status-pill">
                <span className="dot dot-amber" aria-hidden="true" />
                {queuedCount} queued
              </span>
            )}
          </div>
        </header>

        <main className="stage-content">
          <PromptForm />
          <ResultsView />
        </main>
      </div>
    </div>
  );
}
