import { useWorkbench } from "../../context/WorkbenchContext";

export default function HistoryList() {
  const { history, openHistory, loading } = useWorkbench();
  if (history.length === 0) return null;

  return (
    <section className="rail-section rail-history">
      <div className="rail-section-head">
        <h2>Recent Runs</h2>
        <span className="rail-tag">{history.length}</span>
      </div>
      <div className="history-list">
        {history.map((entry) => (
          <button
            key={entry.result.id}
            type="button"
            className="history"
            disabled={loading}
            onClick={() => openHistory(entry)}
          >
            <span className="history-title">{entry.instruction}</span>
            <span className="history-meta">
              {entry.time} · {entry.documentNames.length} doc
              {entry.documentNames.length > 1 ? "s" : ""}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
