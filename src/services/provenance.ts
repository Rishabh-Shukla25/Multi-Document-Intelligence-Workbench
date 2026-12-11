import type { Analysis, DocExtraction } from "../ai/schemas.js";

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

// True only if the quoted evidence really appears in the source text.
export function evidenceInText(evidence: string, text: string): boolean {
  const e = norm(evidence);
  return e.length > 0 && norm(text).includes(e);
}

export type VerifiedExtraction = Omit<DocExtraction, "facts"> & {
  facts: (DocExtraction["facts"][number] & { evidenceVerified: boolean })[];
};

export function verifyExtraction(
  data: DocExtraction,
  text: string,
): VerifiedExtraction {
  return {
    ...data,
    facts: data.facts.map((f) => ({
      ...f,
      evidenceVerified: evidenceInText(f.evidence, text),
    })),
  };
}

export type VerifiedAnalysis = Omit<Analysis, "discrepancies"> & {
  discrepancies: (Omit<Analysis["discrepancies"][number], "sources"> & {
    sources: (Analysis["discrepancies"][number]["sources"][number] & {
      evidenceVerified: boolean;
    })[];
  })[];
};

// Drops sources that cite unknown document ids (hallucinated provenance)
// and flags whether each remaining quote is present in that document.

export function verifyAnalysis(
  result: Analysis,
  textById: Map<string, string>,
): VerifiedAnalysis {
  return {
    ...result,
    discrepancies: result.discrepancies.map((d) => ({
      ...d,
      sources: d.sources
        .filter((s) => textById.has(s.documentId))
        .map((s) => ({
          ...s,
          evidenceVerified: evidenceInText(
            s.evidence,
            textById.get(s.documentId)!,
          ),
        })),
    })),
  };
}
