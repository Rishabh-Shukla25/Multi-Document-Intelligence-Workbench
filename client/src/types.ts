export type Source = {
  documentId: string;
  fileName: string;
  quote: string;
  page?: number;
};

export type FindingCategory =
  | "summary"
  | "comparison"
  | "discrepancy"
  | "missing"
  | "keyValue";

export type Finding = {
  id: string;
  category: FindingCategory;
  kind: "fact" | "interpretation";
  title: string;
  detail: string;
  sources: Source[];
};

export type ComparisonRow = {
  id: string;
  attribute: string;
  values: Record<string, string>;
  status: "match" | "discrepancy" | "missing";
  kind: "fact" | "interpretation";
  sources: Source[];
};

export type DocumentSummary = {
  documentId: string;
  fileName: string;
  summary: string;
  charCount?: number;
  pageCount?: number;
  truncated?: boolean;
};

export type AnalysisResult = {
  id: string;
  findings: Finding[];
  comparisonRows?: ComparisonRow[];
  documentSummaries?: DocumentSummary[];
};

export type UploadedDocument = {
  id: string;
  file: File;
  status: "ready" | "failed";
  error?: string;
  preview?: string;
  charCount?: number;
  truncated?: boolean;
};
