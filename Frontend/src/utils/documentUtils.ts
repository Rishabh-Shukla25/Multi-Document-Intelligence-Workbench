export const ALLOWED_EXTENSIONS = [".pdf", ".txt", ".csv"] as const;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_CLIENT_TEXT_CHARS = 50_000;
const PREVIEW_LENGTH = 160;

/** Returns a stable fingerprint to detect duplicate file selections. */
export function getFileFingerprint(file: File): string {
  return `${file.name.toLowerCase()}::${file.size}::${file.lastModified}`;
}

/** Validates file extension and byte size on the client before ingestion. */
export function validateDocumentFile(file: File): string | undefined {
  const name = file.name.toLowerCase();
  if (!ALLOWED_EXTENSIONS.some((ext) => name.endsWith(ext))) {
    return "Only PDF, TXT and CSV files are supported.";
  }
  if (file.size === 0) {
    return "This file is empty.";
  }
  if (file.size > MAX_FILE_BYTES) {
    return "File is larger than 5 MB.";
  }
  return undefined;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** Reads UTF-8 text safely for TXT/CSV files to power previews and mock analysis. */
export async function readFileTextSafe(file: File): Promise<string> {
  if (typeof file.text === "function") {
    return file.text();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(reader.error ?? new Error("Unable to read file"));
    reader.readAsText(file);
  });
}

export async function extractClientPreview(file: File): Promise<{
  preview?: string;
  charCount?: number;
  truncated?: boolean;
  error?: string;
}> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) {
    return {};
  }

  try {
    const raw = await readFileTextSafe(file);
    const trimmed = raw.trim();
    if (!trimmed) {
      return { error: "File contains no readable text." };
    }
    const truncated = raw.length > MAX_CLIENT_TEXT_CHARS;
    const normalized = trimmed.replace(/\s+/g, " ");
    const preview =
      normalized.length > PREVIEW_LENGTH ? `${normalized.slice(0, PREVIEW_LENGTH)}...` : normalized;
    return { preview, charCount: raw.length, truncated };
  } catch {
    return { error: "Could not read this file." };
  }
}

