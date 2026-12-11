import type {
  AnalysisResult,
  ComparisonRow,
  DocumentSummary,
  Finding,
  Source,
  UploadedDocument,
} from "../types";
import type { AnalysisResponse, BackendFact } from "./backendTypes";

const MISSING = "Missing";

export function humanize(key: string): string {
  const text = key.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : key;
}

const normalise = (text: string) =>
  text.toLowerCase().replace(/\s+/g, " ").trim();

export function mapAnalysisResponse(
  response: AnalysisResponse,
  documents: UploadedDocument[],
): AnalysisResult {
  const { perDocument, result } = response;
  const byServerId = new Map(
    documents.flatMap((d) => (d.serverId ? [[d.serverId, d] as const] : [])),
  );

  const clientId = (serverId: string) =>
    byServerId.get(serverId)?.id ?? serverId;
  const fileName = (serverId: string) =>
    byServerId.get(serverId)?.file.name ??
    perDocument.find((p) => p.documentId === serverId)?.name ??
    serverId;

  const makeSource = (
    serverId: string,
    quote: string,
    verified: boolean,
  ): Source => ({
    documentId: clientId(serverId),
    fileName: fileName(serverId),
    quote,
    verified,
  });

  const findings: Finding[] = [];
  const add = (finding: Omit<Finding, "id">) =>
    findings.push({ id: crypto.randomUUID(), ...finding });

  add({
    category: "summary",
    kind: "interpretation",
    title: "Consolidated summary",
    detail: result.summary,
    sources: [],
  });
  if (result.interpretation.trim()) {
    add({
      category: "summary",
      kind: "interpretation",
      title: "AI interpretation",
      detail: result.interpretation,
      sources: [],
    });
  }

  const docIds = perDocument.map((p) => p.documentId);
  const flaggedFields = new Set(
    result.discrepancies.map((d) => normalise(d.field)),
  );

  const factsFor = (field: string): { serverId: string; fact: BackendFact }[] =>
    perDocument.flatMap((p) =>
      p.data.facts
        .filter((fact) => normalise(fact.key) === normalise(field))
        .map((fact) => ({ serverId: p.documentId, fact })),
    );

  const comparisonRows: ComparisonRow[] = result.comparisonTable.rows.map(
    (row) => {
      const values: Record<string, string> = {};
      const present = new Set<string>();
      let missingCount = 0;

      for (const serverId of docIds) {
        const raw =
          row.values.find((v) => v.documentId === serverId)?.value ?? "";
        if (raw.trim() === "") {
          values[clientId(serverId)] = MISSING;
          missingCount += 1;
        } else {
          values[clientId(serverId)] = raw;
          present.add(normalise(raw));
        }
      }

      const status: ComparisonRow["status"] =
        present.size > 1 || flaggedFields.has(normalise(row.field))
          ? "discrepancy"
          : missingCount > 0
            ? "missing"
            : "match";

      let sources = factsFor(row.field).map(({ serverId, fact }) =>
        makeSource(serverId, fact.evidence, fact.evidenceVerified),
      );
      if (sources.length === 0) {
        const discrepancy = result.discrepancies.find(
          (d) => normalise(d.field) === normalise(row.field),
        );
        sources = (discrepancy?.sources ?? []).map((s) =>
          makeSource(s.documentId, s.evidence, s.evidenceVerified),
        );
      }

      return {
        id: crypto.randomUUID(),
        attribute: humanize(row.field),
        values,
        status,
        kind: "fact",
        sources,
      };
    },
  );

  for (const row of comparisonRows) {
    if (row.status !== "match") continue;
    add({
      category: "comparison",
      kind: "fact",
      title: `Consistent ${row.attribute}`,
      detail: `All documents report "${Object.values(row.values)[0]}".`,
      sources: row.sources,
    });
  }

  for (const d of result.discrepancies) {
    add({
      category: "discrepancy",
      kind: "fact",
      title: `Mismatch in ${humanize(d.field)}`,
      detail: `${d.description} Severity: ${d.severity}.`,
      sources: d.sources.map((s) =>
        makeSource(s.documentId, s.evidence, s.evidenceVerified),
      ),
    });
  }

  for (const m of result.missingInformation) {
    const names = m.expectedIn.map(fileName).join(", ");
    add({
      category: "missing",
      kind: "fact",
      title: `Missing ${m.item}`,
      detail: names ? `${m.reason} Not found in: ${names}.` : m.reason,
      sources: [],
    });
  }

  for (const p of perDocument) {
    for (const fact of p.data.facts) {
      add({
        category: "keyValue",
        kind: "fact",
        title: `${humanize(fact.key)}: ${fact.value}`,
        detail: `Extracted directly from ${fileName(p.documentId)}.`,
        sources: [
          makeSource(p.documentId, fact.evidence, fact.evidenceVerified),
        ],
      });
    }
  }

  const documentSummaries: DocumentSummary[] = perDocument.map((p) => {
    return {
      documentId: clientId(p.documentId),
      fileName: fileName(p.documentId),
      summary: p.data.summary,
      truncated: p.truncated,
    };
  });

  return {
    id: response.analysisId,
    findings,
    comparisonRows: comparisonRows.length > 0 ? comparisonRows : undefined,
    documentSummaries,
  };
}
