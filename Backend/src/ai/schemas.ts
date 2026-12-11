import { z } from "zod";

export const DocExtractionSchema = z.object({
  documentType: z
    .string()
    .describe(
      "e.g. application form, licence certificate, financial statement",
    ),
  summary: z.string().describe("1-2 sentence neutral summary of this document"),
  facts: z.array(
    z.object({
      key: z
        .string()
        .describe(
          "Normalised snake_case field name, e.g. company_name, licence_number",
        ),
      value: z.string().describe("Value exactly as written in the document"),
      evidence: z
        .string()
        .describe(
          "Short VERBATIM quote from the document that contains the value",
        ),
    }),
  ),
});
export type DocExtraction = z.infer<typeof DocExtractionSchema>;

const SourceRef = z.object({
  documentId: z.string(),
  value: z.string().describe("The value this document states"),
  evidence: z.string().describe("Short VERBATIM quote from that document"),
});

export const AnalysisSchema = z.object({
  summary: z
    .string()
    .describe("Consolidated summary answering the user's task"),
  comparisonTable: z.object({
    columns: z.array(z.object({ documentId: z.string(), name: z.string() })),
    rows: z.array(
      z.object({
        field: z.string(),
        values: z.array(
          z.object({
            documentId: z.string(),
            value: z
              .string()
              .describe("Value in this document, or empty string if absent"),
          }),
        ),
      }),
    ),
  }),
  discrepancies: z.array(
    z.object({
      field: z.string(),
      description: z.string(),
      severity: z.enum(["low", "medium", "high"]),
      sources: z.array(SourceRef),
    }),
  ),
  missingInformation: z.array(
    z.object({
      item: z.string(),
      expectedIn: z
        .array(z.string())
        .describe("Document ids where it was expected"),
      reason: z.string(),
    }),
  ),
  interpretation: z
    .string()
    .describe(
      "AI opinion/inference only. Must be clearly separate from extracted facts",
    ),
});
export type Analysis = z.infer<typeof AnalysisSchema>;
