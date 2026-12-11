import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { useWorkbench } from "../../context/WorkbenchContext";

export default function UploadZone() {
  const { documents, addFiles, uploadQueued, uploading, loading } =
    useWorkbench();
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const queuedCount = documents.filter((d) => d.status === "queued").length;
  const busy = uploading || loading;

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    addFiles(Array.from(e.dataTransfer.files));
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    addFiles(Array.from(e.target.files ?? []));
    e.target.value = "";
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={dragging ? "upload-zone dragging" : "upload-zone"}
    >
      <div className="upload-icon" aria-hidden="true">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
      </div>
      <p className="upload-title">Drop files to add</p>
      <p className="upload-subtitle">PDF, TXT or CSV · max 5 MB each</p>
      <div className="upload-actions">
        <button
          type="button"
          className="btn-rail-ghost upload-trigger"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
        >
          Browse files
        </button>
        <button
          type="button"
          className="btn-rail-primary"
          onClick={() => void uploadQueued()}
          disabled={queuedCount === 0 || busy}
        >
          {uploading
            ? "Uploading..."
            : queuedCount > 0
              ? `Upload documents (${queuedCount})`
              : "Upload documents"}
        </button>
      </div>
      <input
        ref={inputRef}
        className="sr-only-input"
        type="file"
        multiple
        accept=".pdf,.txt,.csv"
        onChange={handleChange}
        aria-label="Choose documents"
      />
    </div>
  );
}
