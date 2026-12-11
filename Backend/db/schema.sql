CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS documents (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  original_name TEXT NOT NULL,
  mime_type     TEXT NOT NULL,
  size_bytes    INT  NOT NULL,
  status        TEXT NOT NULL CHECK (status IN ('ready','failed')),
  text_content  TEXT,
  truncated     BOOLEAN NOT NULL DEFAULT FALSE,
  error         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS analyses (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prompt       TEXT NOT NULL,
  document_ids UUID[] NOT NULL,
  per_document JSONB NOT NULL,   -- Step 1: extracted facts per doc
  result       JSONB NOT NULL,   -- Step 2: cross document analysis
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);