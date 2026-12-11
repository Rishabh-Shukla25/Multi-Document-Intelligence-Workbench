import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { pool } from "../config/db.js";
import { extractText, isAllowedExt } from "../services/extract.js";
import { analyseCollectively, extractFromDocument } from "../ai/llm.js";
import { verifyAnalysis, verifyExtraction } from "../services/provenance.js";

const AnalysisBody = z.object({
  prompt: z.string().trim().min(5).max(2000),
  documentIds: z.array(z.uuid()).min(1).max(10),
});

interface DocRow {
  id: string;
  original_name: string;
  text_content: string;
  truncated: boolean;
}

export const createDocuments = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    if (!files.length) {
      res.status(400).json({ error: "No files uploaded" });
      return;
    }

    const results = [];
    for (const f of files) {
      const name = f.originalname.replace(/[^\w.\- ]/g, "_");
      let status: "ready" | "failed" = "ready";
      let text: string | null = null;
      let truncated = false;
      let error: string | null = null;

      try {
        if (!isAllowedExt(name))
          throw new Error("Unsupported file type (use pdf, txt, csv)");
        ({ text, truncated } = await extractText(f.buffer, name));
      } catch (e) {
        status = "failed";
        error = e instanceof Error ? e.message : "Unreadable document";
      }

      const { rows } = await pool.query(
        `INSERT INTO documents (original_name, mime_type, size_bytes, status, text_content, truncated, error)
         VALUES ($1,$2,$3,$4,$5,$6,$7)
         RETURNING id, original_name, status, truncated, error`,
        [name, f.mimetype, f.size, status, text, truncated, error],
      );
      results.push(rows[0]);
    }
    res.status(201).json({ documents: results });
  } catch (err) {
    next(err);
  }
};

export const createAnalysis = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const parsed = AnalysisBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: z.flattenError(parsed.error) });
      return;
    }
    const { prompt } = parsed.data;
    const documentIds = [...new Set(parsed.data.documentIds)];

    const { rows: docs } = await pool.query<DocRow>(
      `SELECT id, original_name, text_content, truncated
       FROM documents WHERE id = ANY($1::uuid[]) AND status = 'ready'`,
      [documentIds],
    );
    if (!docs.length) {
      res.status(404).json({ error: "No readable documents found" });
      return;
    }

    const skippedDocumentIds = documentIds.filter(
      (id) => !docs.some((d) => d.id === id),
    );
    const textById = new Map(docs.map((d) => [d.id, d.text_content]));

    // Step 1: each document analysed independently
    const extractions = [];
    for (const d of docs) {
      extractions.push({
        documentId: d.id,
        name: d.original_name,
        truncated: d.truncated,
        data: await extractFromDocument(
          { id: d.id, name: d.original_name, text: d.text_content },
          prompt,
        ),
      });
    }

    // Step 2: collective analysis over structured extractions only
    const analysis = await analyseCollectively(extractions, prompt);

    // Provenance: confirm every quote really exists in its source document
    const perDocument = extractions.map((e) => ({
      ...e,
      data: verifyExtraction(e.data, textById.get(e.documentId)!),
    }));
    const result = verifyAnalysis(analysis, textById);

    const { rows } = await pool.query(
      `INSERT INTO analyses (prompt, document_ids, per_document, result)
       VALUES ($1,$2,$3,$4) RETURNING id, created_at`,
      [
        prompt,
        docs.map((d) => d.id),
        JSON.stringify(perDocument),
        JSON.stringify(result),
      ],
    );

    res.json({
      analysisId: rows[0].id,
      createdAt: rows[0].created_at,
      skippedDocumentIds,
      perDocument,
      result,
    });
  } catch (err) {
    next(err);
  }
};
