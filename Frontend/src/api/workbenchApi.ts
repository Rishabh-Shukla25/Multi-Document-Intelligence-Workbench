import type { AnalysisResult, UploadedDocument } from "../types";
import type { AnalysisResponse, UploadResponse } from "./backendTypes";
import { mapAnalysisResponse } from "./mapAnalysis";

const API_BASE = (
  (import.meta.env.VITE_API_URL as string | undefined) ||
  "http://localhost:3000"
).replace(/\/$/, "");

export const MAX_DOCUMENTS = 10;
export const MIN_INSTRUCTION_CHARS = 5;

async function readErrorMessage(response: Response): Promise<string> {
  const fallback = `Request failed (${response.status}).`;
  try {
    const body = (await response.json()) as {
      error?: unknown;
      message?: unknown;
    };
    const error = body.error ?? body.message;
    if (typeof error === "string" && error) return error;
    if (error && typeof error === "object") {
      const { formErrors = [], fieldErrors = {} } = error as {
        formErrors?: string[];
        fieldErrors?: Record<string, string[]>;
      };
      const parts = [
        ...formErrors,
        ...Object.entries(fieldErrors).map(
          ([field, messages]) => `${field}: ${messages.join(", ")}`,
        ),
      ];
      if (parts.length > 0) return parts.join("; ");
    }
  } catch {}
  return fallback;
}

async function request<T>(path: string, init: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, init);
  } catch {
    throw new Error(
      `Cannot reach the backend at ${API_BASE}. Is the server running?`,
    );
  }
  if (!response.ok) throw new Error(await readErrorMessage(response));
  return (await response.json()) as T;
}

export async function uploadDocuments(
  documents: UploadedDocument[],
): Promise<UploadedDocument[]> {
  const form = new FormData();
  for (const doc of documents) form.append("files", doc.file, doc.file.name);

  const { documents: uploaded } = await request<UploadResponse>(
    "/api/documents",
    {
      method: "POST",
      body: form,
    },
  );
  if (uploaded.length !== documents.length) {
    throw new Error("The server returned an unexpected upload response.");
  }

  return documents.map((doc, index) => {
    const remote = uploaded[index];
    return remote.status === "ready"
      ? {
          ...doc,
          serverId: remote.id,
          status: "uploaded",
          error: undefined,
          truncated: remote.truncated,
        }
      : {
          ...doc,
          status: "failed",
          error: remote.error ?? "The server could not read this document.",
        };
  });
}

export async function runAnalysis(
  documents: UploadedDocument[],
  instruction: string,
): Promise<AnalysisResult> {
  const documentIds = documents.map((d) => d.serverId);
  if (documentIds.length === 0 || documentIds.some((id) => !id)) {
    throw new Error("Upload the documents before running the analysis.");
  }

  const response = await request<AnalysisResponse>("/api/analyses", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: instruction.trim(), documentIds }),
  });
  return mapAnalysisResponse(response, documents);
}
