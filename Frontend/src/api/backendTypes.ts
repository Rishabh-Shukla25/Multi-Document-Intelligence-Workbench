export type BackendDocument = {
  id: string;
  original_name: string;
  status: "ready" | "failed";
  truncated: boolean;
  error: string | null;
};

export type UploadResponse = {
  documents: BackendDocument[];
};

export type BackendFact = {
  key: string;
  value: string;
  evidence: string;
  evidenceVerified: boolean;
};

export type BackendDocExtraction = {
  documentType: string;
  summary: string;
  facts: BackendFact[];
};

export type BackendPerDocument = {
  documentId: string;
  name: string;
  truncated: boolean;
  data: BackendDocExtraction;
};

export type BackendSource = {
  documentId: string;
  value: string;
  evidence: string;
  evidenceVerified: boolean;
};

export type BackendDiscrepancy = {
  field: string;
  description: string;
  severity: "low" | "medium" | "high";
  sources: BackendSource[];
};

export type BackendMissingInfo = {
  item: string;
  expectedIn: string[];
  reason: string;
};

export type BackendComparisonRow = {
  field: string;
  values: { documentId: string; value: string }[];
};

export type BackendAnalysis = {
  summary: string;
  comparisonTable: {
    columns: { documentId: string; name: string }[];
    rows: BackendComparisonRow[];
  };
  discrepancies: BackendDiscrepancy[];
  missingInformation: BackendMissingInfo[];
  interpretation: string;
};

export type AnalysisResponse = {
  analysisId: string;
  createdAt: string;
  skippedDocumentIds: string[];
  perDocument: BackendPerDocument[];
  result: BackendAnalysis;
};
