import { useWorkbench } from "../../context/WorkbenchContext";
import type { UploadStatus } from "../../types";
import { formatFileSize } from "../../utils/documentUtils";

const STATUS_LABEL: Record<UploadStatus, string> = {
  queued: "Queued",
  uploaded: "Uploaded",
  failed: "Failed",
};

function getExtensionBadge(fileName: string): string {
  const parts = fileName.split(".");
  return parts.length > 1 ? parts[parts.length - 1].toUpperCase() : "FILE";
}

export default function DocumentList() {
  const {
    documents,
    removeDocument,
    clearDocuments,
    uploadNotice,
    uploadError,
    uploading,
    loading,
  } = useWorkbench();
  const busy = uploading || loading;
  const uploadedCount = documents.filter((d) => d.status === "uploaded").length;

  return (
    <section className="doc-list-section" aria-label="Documents">
      {uploadNotice && (
        <p role="status" className="rail-notice">
          {uploadNotice}
        </p>
      )}
      {uploadError && (
        <p role="alert" className="rail-error">
          {uploadError}
        </p>
      )}
      {documents.length === 0 ? (
        <p className="rail-empty">
          No files yet. Browse for 2+ documents, then upload them.
        </p>
      ) : (
        <>
          <div className="documents-header">
            <span className="documents-count">
              {uploadedCount} of {documents.length} uploaded
            </span>
            <button
              type="button"
              className="rail-link-btn"
              onClick={clearDocuments}
              disabled={busy}
            >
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
                  <span className={`ext-badge ext-${ext.toLowerCase()}`}>
                    {ext}
                  </span>
                  <div className="document-main">
                    <div className="document-top-row">
                      <span className="document-name">
                        {doc.file.name} ({formatFileSize(doc.file.size)})
                      </span>
                      <span className={`status ${doc.status}`}>
                        {STATUS_LABEL[doc.status]}
                      </span>
                    </div>
                    {doc.truncated && (
                      <span className="doc-meta">
                        Long document: only the first part is analysed
                      </span>
                    )}
                    {doc.error && (
                      <span className="rail-error">{doc.error}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn-rail-remove"
                    onClick={() => removeDocument(doc.id)}
                    disabled={busy}
                    aria-label={`Remove ${doc.file.name}`}
                    title={`Remove ${doc.file.name}`}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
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
