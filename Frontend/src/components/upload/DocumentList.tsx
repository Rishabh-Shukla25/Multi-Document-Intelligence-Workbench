import { useWorkbench } from "../../context/WorkbenchContext";
import { formatFileSize } from "../../utils/documentUtils";

function getExtensionBadge(fileName: string): string {
  const parts = fileName.split(".");
  return parts.length > 1 ? parts[parts.length - 1].toUpperCase() : "FILE";
}

export default function DocumentList() {
  const { documents, removeDocument, clearDocuments, uploadNotice, loading } = useWorkbench();

  return (
    <section className="doc-list-section" aria-label="Uploaded documents">
      {uploadNotice && (
        <p role="status" className="rail-notice">
          {uploadNotice}
        </p>
      )}
      {documents.length === 0 ? (
        <p className="rail-empty">No files queued. Upload 2+ documents to run cross-checks.</p>
      ) : (
        <>
          <div className="documents-header">
            <span className="documents-count">
              {documents.filter((d) => d.status === "ready").length} of {documents.length} ready
            </span>
            <button type="button" className="rail-link-btn" onClick={clearDocuments} disabled={loading}>
              Clear all
            </button>
          </div>
          <ul className="documents">
            {documents.map((doc) => {
              const ext = getExtensionBadge(doc.file.name);
              return (
                <li
                  key={doc.id}
                  className={`document ${doc.status === "failed" ? "document-failed" : ""}`}
                >
                  <span className={`ext-badge ext-${ext.toLowerCase()}`}>{ext}</span>
                  <div className="document-main">
                    <div className="document-top-row">
                      <span className="document-name">
                        {doc.file.name} ({formatFileSize(doc.file.size)})
                      </span>
                      <span className={`status ${doc.status}`}>
                        {doc.status === "ready" ? "Ready" : "Failed"}
                      </span>
                    </div>
                    {doc.charCount !== undefined && (
                      <span className="doc-chars">{doc.charCount.toLocaleString()} chars extracted</span>
                    )}
                    {doc.truncated && (
                      <span className="doc-meta">Truncated at 50k chars for preview</span>
                    )}
                    {doc.preview && <span className="doc-preview">{doc.preview}</span>}
                    {doc.error && <span className="rail-error">{doc.error}</span>}
                  </div>
                  <button
                    type="button"
                    className="btn-rail-remove"
                    onClick={() => removeDocument(doc.id)}
                    disabled={loading}
                    aria-label={`Remove ${doc.file.name}`}
                    title={`Remove ${doc.file.name}`}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
