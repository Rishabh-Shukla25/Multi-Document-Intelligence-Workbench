import type {
  AnalysisResult,
  ComparisonRow,
  DocumentSummary,
  Finding,
  UploadedDocument,
} from "../types";
import { MAX_CLIENT_TEXT_CHARS, readFileTextSafe } from "../utils/documentUtils";

const API_BASE = import.meta.env.VITE_API_URL?.replace(/\/$/, "");

type ParsedDoc = {
  doc: UploadedDocument;
  text: string;
  truncated: boolean;
  pairs: Map<string, { label: string; value: string; quote: string }>;
};

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function parsePairs(text: string): Map<string, { label: string; value: string; quote: string }> {
  const map = new Map<string, { label: string; value: string; quote: string }>();
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    const colonIdx = line.indexOf(":");
    if (colonIdx > 0 && colonIdx < 60) {
      const label = line.slice(0, colonIdx).trim();
      const value = line.slice(colonIdx + 1).trim();
      if (label && value) {
        map.set(label.toLowerCase(), { label, value, quote: line });
        continue;
      }
    }
  }

  // Fallback for simple 2-line CSV (header row + first data row)
  if (map.size === 0 && lines.length >= 2 && lines[0].includes(",") && lines[1].includes(",")) {
    const headers = splitCsvLine(lines[0]);
    const values = splitCsvLine(lines[1]);
    headers.forEach((header, idx) => {
      const val = values[idx];
      if (header && val) {
        map.set(header.toLowerCase(), {
          label: header,
          value: val,
          quote: `${header}: ${val}`,
        });
      }
    });
  }

  return map;
}

async function readForAnalysis(doc: UploadedDocument): Promise<ParsedDoc> {
  if (doc.file.name.toLowerCase().endsWith(".pdf")) {
    return { doc, text: "", truncated: false, pairs: new Map() };
  }
  try {
    const raw = await readFileTextSafe(doc.file);
    const truncated = raw.length > MAX_CLIENT_TEXT_CHARS;
    const text = truncated ? raw.slice(0, MAX_CLIENT_TEXT_CHARS) : raw;
    return { doc, text, truncated, pairs: parsePairs(text) };
  } catch {
    return { doc, text: "", truncated: false, pairs: new Map() };
  }
}

function buildMockResult(parsed: ParsedDoc[], instruction: string): AnalysisResult {
  const findings: Finding[] = [];
  const comparisonRows: ComparisonRow[] = [];

  const documentSummaries: DocumentSummary[] = parsed.map(({ doc, text, truncated, pairs }) => {
    const isPdf = doc.file.name.toLowerCase().endsWith(".pdf");
    const summary = isPdf
      ? `PDF queued (${(doc.file.size / 1024).toFixed(1)} KB). Connect a backend parser (e.g. pdf-parse) to extract full PDF text.`
      : `Extracted ${pairs.size} structured field(s) from ${text.length} characters${truncated ? " (truncated for client preview)" : ""}.`;

    return {
      documentId: doc.id,
      fileName: doc.file.name,
      summary,
      charCount: isPdf ? undefined : text.length,
      truncated,
    };
  });

  // Consolidated summary (AI interpretation)
  findings.push({
    id: crypto.randomUUID(),
    category: "summary",
    kind: "interpretation",
    title: `Analysis across ${parsed.length} document${parsed.length > 1 ? "s" : ""}`,
    detail: `Processed ${parsed.map((p) => p.doc.file.name).join(", ")} for instruction: "${instruction.trim()}". (Client-side preview mode active; set VITE_API_URL to connect your backend LLM pipeline.)`,
    sources: parsed.map(({ doc, text }) => ({
      documentId: doc.id,
      fileName: doc.file.name,
      quote: text.split(/\r?\n/).find((l) => l.trim())?.trim() || `${doc.file.name} (${doc.file.size} bytes)`,
    })),
  });

  // Independent key-value extractions (Extracted facts)
  for (const { doc, pairs } of parsed) {
    if (pairs.size > 0) {
      for (const [, entry] of Array.from(pairs.entries()).slice(0, 6)) {
        findings.push({
          id: crypto.randomUUID(),
          category: "keyValue",
          kind: "fact",
          title: `${entry.label}: ${entry.value}`,
          detail: `Extracted directly from ${doc.file.name}.`,
          sources: [{ documentId: doc.id, fileName: doc.file.name, quote: entry.quote }],
        });
      }
    } else {
      findings.push({
        id: crypto.randomUUID(),
        category: "keyValue",
        kind: "fact",
        title: `Document ingested: ${doc.file.name}`,
        detail: doc.file.name.toLowerCase().endsWith(".pdf")
          ? "PDF file validated on client; server-side OCR/PDF parser required for text extraction."
          : "Plain text ingested without structured key-value pairs.",
        sources: [{ documentId: doc.id, fileName: doc.file.name, quote: `${doc.file.name} (${doc.file.size} bytes)` }],
      });
    }
  }

  // Cross-document comparison when 2+ documents have parsed fields
  if (parsed.length >= 2) {
    const allKeys = new Map<string, string>();
    for (const p of parsed) {
      for (const [k, v] of p.pairs.entries()) {
        if (!allKeys.has(k)) allKeys.set(k, v.label);
      }
    }

    for (const [key, displayLabel] of allKeys.entries()) {
      const values: Record<string, string> = {};
      const sources: Finding["sources"] = [];
      const distinctValues = new Set<string>();
      let missingCount = 0;

      for (const p of parsed) {
        const match = p.pairs.get(key);
        if (match) {
          values[p.doc.id] = match.value;
          distinctValues.add(match.value.toLowerCase());
          sources.push({ documentId: p.doc.id, fileName: p.doc.file.name, quote: match.quote });
        } else {
          values[p.doc.id] = "Missing";
          missingCount += 1;
        }
      }

      const status: ComparisonRow["status"] =
        distinctValues.size > 1 ? "discrepancy" : missingCount > 0 ? "missing" : "match";

      comparisonRows.push({
        id: crypto.randomUUID(),
        attribute: displayLabel,
        values,
        status,
        kind: "fact",
        sources,
      });

      if (distinctValues.size > 1) {
        const presentDocs = parsed.filter((p) => values[p.doc.id] !== "Missing");
        findings.push({
          id: crypto.randomUUID(),
          category: "discrepancy",
          kind: "fact",
          title: `Mismatch in ${displayLabel}`,
          detail: presentDocs
            .map((p) => `${p.doc.file.name}: "${values[p.doc.id]}"`)
            .join(" vs "),
          sources,
        });
      }

      if (missingCount > 0) {
        const missingDocs = parsed
          .filter((p) => values[p.doc.id] === "Missing")
          .map((p) => p.doc.file.name);
        findings.push({
          id: crypto.randomUUID(),
          category: "missing",
          kind: "fact",
          title: `Missing ${displayLabel}`,
          detail: `Not found in: ${missingDocs.join(", ")}.`,
          sources,
        });
      }

      if (distinctValues.size === 1 && missingCount === 0) {
        findings.push({
          id: crypto.randomUUID(),
          category: "comparison",
          kind: "fact",
          title: `Consistent ${displayLabel}`,
          detail: `All documents report "${Object.values(values)[0]}".`,
          sources,
        });
      }
    }
  }

  return {
    id: crypto.randomUUID(),
    findings,
    comparisonRows: comparisonRows.length > 0 ? comparisonRows : undefined,
    documentSummaries,
  };
}

/**
 * Calls the backend analysis endpoint when VITE_API_URL is configured;
 * otherwise runs a deterministic client-side preview analysis.
 */
export async function analyseDocuments(
  documents: UploadedDocument[],
  instruction: string
): Promise<AnalysisResult> {
  if (API_BASE) {
    const formData = new FormData();
    formData.append("instruction", instruction.trim());
    for (const doc of documents) {
      formData.append("files", doc.file, doc.file.name);
      formData.append("documentIds", doc.id);
    }

    const response = await fetch(`${API_BASE}/api/analyse`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      let message = `Analysis request failed (${response.status}).`;
      try {
        const body = (await response.json()) as { error?: string; message?: string };
        if (body.error || body.message) message = body.error ?? body.message ?? message;
      } catch {
        // Ignore non-JSON error body
      }
      throw new Error(message);
    }

    return (await response.json()) as AnalysisResult;
  }

  await new Promise((resolve) => setTimeout(resolve, 250));
  const parsed = await Promise.all(documents.map(readForAnalysis));
  return buildMockResult(parsed, instruction);
}

