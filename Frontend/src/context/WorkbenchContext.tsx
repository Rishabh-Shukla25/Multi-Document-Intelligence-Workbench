import { createContext, useContext, useState, type ReactNode } from "react";
import {
  MAX_DOCUMENTS,
  MIN_INSTRUCTION_CHARS,
  runAnalysis,
  uploadDocuments,
} from "../api/workbenchApi";
import type { AnalysisResult, UploadedDocument } from "../types";
import {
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
  uploadQueued: () => Promise<void>;
  uploading: boolean;
  uploadError: string | null;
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

function toQueuedDocument(file: File): UploadedDocument {
  const error = validateDocumentFile(file);
  return {
    id: crypto.randomUUID(),
    file,
    status: error ? "failed" : "queued",
    error,
  };
}

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

export function WorkbenchProvider({ children }: { children: ReactNode }) {
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [instruction, setInstruction] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [activeHistoryDocNames, setActiveHistoryDocNames] = useState<
    string[] | null
  >(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  const addFiles = (files: File[]) => {
    const existingKeys = new Set(
      documents.map((d) => getFileFingerprint(d.file)),
    );
    const newDocs: UploadedDocument[] = [];
    const duplicates: string[] = [];
    let overflow = 0;

    for (const file of files) {
      const key = getFileFingerprint(file);
      if (existingKeys.has(key)) {
        duplicates.push(file.name);
        continue;
      }
      if (documents.length + newDocs.length >= MAX_DOCUMENTS) {
        overflow += 1;
        continue;
      }
      existingKeys.add(key);
      newDocs.push(toQueuedDocument(file));
    }

    const notices: string[] = [];
    if (duplicates.length > 0) {
      notices.push(
        `Skipped duplicate ${duplicates.length > 1 ? "files" : "file"}: ${duplicates.join(", ")}.`,
      );
    }
    if (overflow > 0) {
      notices.push(
        `At most ${MAX_DOCUMENTS} documents are supported. Skipped ${plural(overflow, "file")}.`,
      );
    }
    setUploadNotice(notices.length > 0 ? notices.join(" ") : null);

    if (newDocs.length === 0) return;

    setDocuments((prev) => [...prev, ...newDocs]);
    setResult(null);
    setActiveHistoryDocNames(null);
    setError(null);
    setUploadError(null);
  };

  const removeDocument = (id: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
    setResult(null);
    setActiveHistoryDocNames(null);
    setUploadNotice(null);
    setUploadError(null);
  };

  const clearDocuments = () => {
    setDocuments([]);
    setResult(null);
    setActiveHistoryDocNames(null);
    setUploadNotice(null);
    setUploadError(null);
    setError(null);
  };

  const openHistory = (entry: HistoryEntry) => {
    setInstruction(entry.instruction);
    setResult(entry.result);
    setActiveHistoryDocNames(entry.documentNames);
    setError(null);
  };

  const uploadQueued = async () => {
    const queued = documents.filter((d) => d.status === "queued");
    if (queued.length === 0) return;

    setUploadError(null);
    setUploadNotice(null);
    setUploading(true);
    try {
      const updated = await uploadDocuments(queued);
      const byId = new Map(updated.map((d) => [d.id, d]));
      setDocuments((prev) => prev.map((d) => byId.get(d.id) ?? d));
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Upload failed. Please try again.",
      );
    } finally {
      setUploading(false);
    }
  };

  const analyse = async () => {
    const uploaded = documents.filter((d) => d.status === "uploaded");
    if (uploaded.length === 0) {
      setError("Upload at least one document before running the analysis.");
      return;
    }
    if (instruction.trim().length < MIN_INSTRUCTION_CHARS) {
      setError(
        `Instruction must be at least ${MIN_INSTRUCTION_CHARS} characters.`,
      );
      return;
    }

    setError(null);
    setResult(null);
    setActiveHistoryDocNames(null);
    setLoading(true);

    try {
      const next = await runAnalysis(uploaded, instruction);
      setResult(next);
      const documentNames = uploaded.map((d) => d.file.name);
      setHistory((prev) =>
        [
          {
            result: next,
            instruction,
            time: new Date().toLocaleTimeString(),
            documentNames,
          },
          ...prev,
        ].slice(0, 10),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to analyse documents. Please try again.",
      );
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
        uploadQueued,
        uploading,
        uploadError,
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

export function useWorkbench() {
  const value = useContext(WorkbenchContext);
  if (!value)
    throw new Error("useWorkbench must be used inside WorkbenchProvider");
  return value;
}
