import { createContext, useContext, useState, type ReactNode } from "react";
import { analyseDocuments } from "../api/workbenchApi";
import type { AnalysisResult, UploadedDocument } from "../types";
import {
  extractClientPreview,
  getFileFingerprint,
  validateDocumentFile,
} from "../utils/documentUtils";

export type HistoryEntry = {
  result: AnalysisResult;
  instruction: string;
  time: string;
  documentNames: string[];
};

type WorkbenchValue = {
  documents: UploadedDocument[];
  addFiles: (files: File[]) => void;
  removeDocument: (id: string) => void;
  clearDocuments: () => void;
  uploadNotice: string | null;
  instruction: string;
  setInstruction: (text: string) => void;
  result: AnalysisResult | null;
  activeHistoryDocNames: string[] | null;
  loading: boolean;
  error: string | null;
  analyse: () => Promise<void>;
  history: HistoryEntry[];
  openHistory: (entry: HistoryEntry) => void;
};

const WorkbenchContext = createContext<WorkbenchValue | null>(null);

function toInitialDocument(file: File): UploadedDocument {
  const error = validateDocumentFile(file);
  return {
    id: crypto.randomUUID(),
    file,
    status: error ? "failed" : "ready",
    error,
  };
}

export function WorkbenchProvider({ children }: { children: ReactNode }) {
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [instruction, setInstruction] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [activeHistoryDocNames, setActiveHistoryDocNames] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  const addFiles = (files: File[]) => {
    const existingKeys = new Set(documents.map((d) => getFileFingerprint(d.file)));
    const newDocs: UploadedDocument[] = [];
    const skippedNames: string[] = [];

    for (const file of files) {
      const key = getFileFingerprint(file);
      if (existingKeys.has(key)) {
        skippedNames.push(file.name);
        continue;
      }
      existingKeys.add(key);
      newDocs.push(toInitialDocument(file));
    }

    setUploadNotice(
      skippedNames.length > 0
        ? `Skipped duplicate file${skippedNames.length > 1 ? "s" : ""}: ${skippedNames.join(", ")}`
        : null
    );

    if (newDocs.length === 0) return;

    setDocuments((prev) => [...prev, ...newDocs]);
    setResult(null);
    setActiveHistoryDocNames(null);
    setError(null);

    // Enrich valid text/CSV files with preview & large-file truncation metadata asynchronously
    for (const doc of newDocs) {
      if (doc.status !== "ready") continue;
      void extractClientPreview(doc.file).then((meta) => {
        if (!meta.error && !meta.preview && meta.charCount === undefined) return;
        setDocuments((prev) =>
          prev.map((item) => {
            if (item.id !== doc.id) return item;
            if (meta.error) {
              return { ...item, status: "failed", error: meta.error };
            }
            return {
              ...item,
              preview: meta.preview,
              charCount: meta.charCount,
              truncated: meta.truncated,
            };
          })
        );
      });
    }
  };

  const removeDocument = (id: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
    setResult(null); // old findings may cite the removed file
    setActiveHistoryDocNames(null);
    setUploadNotice(null);
  };

  const clearDocuments = () => {
    setDocuments([]);
    setResult(null);
    setActiveHistoryDocNames(null);
    setUploadNotice(null);
    setError(null);
  };

  const openHistory = (entry: HistoryEntry) => {
    setInstruction(entry.instruction);
    setResult(entry.result);
    setActiveHistoryDocNames(entry.documentNames);
    setError(null);
  };

  const analyse = async () => {
    const ready = documents.filter((d) => d.status === "ready");
    if (ready.length === 0 || !instruction.trim()) {
      setError("Add at least one valid document and an instruction.");
      return;
    }

    setError(null);
    setResult(null);
    setActiveHistoryDocNames(null);
    setLoading(true);

    try {
      const next = await analyseDocuments(ready, instruction);
      setResult(next);
      const docNames = ready.map((d) => d.file.name);
      setHistory((prev) =>
        [{ result: next, instruction, time: new Date().toLocaleTimeString(), documentNames: docNames }, ...prev].slice(
          0,
          10
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to analyse documents. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <WorkbenchContext.Provider
      value={{
        documents,
        addFiles,
        removeDocument,
        clearDocuments,
        uploadNotice,
        instruction,
        setInstruction,
        result,
        activeHistoryDocNames,
        loading,
        error,
        analyse,
        history,
        openHistory,
      }}
    >
      {children}
    </WorkbenchContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWorkbench() {
  const value = useContext(WorkbenchContext);
  if (!value) throw new Error("useWorkbench must be used inside WorkbenchProvider");
  return value;
}
