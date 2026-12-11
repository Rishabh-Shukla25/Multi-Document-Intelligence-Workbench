import pdf from "pdf-parse/lib/pdf-parse.js";
import path from "node:path";
import { config } from "../config/config.js";

const ALLOWED = new Set([".pdf", ".txt", ".csv"]);

export const isAllowedExt = (name: string) =>
  ALLOWED.has(path.extname(name).toLowerCase());

export async function extractText(buf: Buffer, name: string) {
  const ext = path.extname(name).toLowerCase();
  let text: string;

  if (ext === ".pdf") {
    if (buf.subarray(0, 5).toString() !== "%PDF-") {
      throw new Error("File is not a valid PDF");
    }
    try {
      // PDFs can contain NUL bytes, which PostgreSQL text columns reject
      text = (await pdf(buf)).text.replace(/\u0000/g, "");
    } catch {
      throw new Error("PDF could not be parsed (corrupt or encrypted)");
    }
  } else {
    text = buf.toString("utf8");
    if (text.includes("\u0000")) throw new Error("File appears to be binary");
  }

  text = text.replace(/[ \t]+\n/g, "\n").trim();
  if (!text) throw new Error("No readable text found (scanned PDF? needs OCR)");

  const truncated = text.length > config.MAX_CHARS_PER_DOC;
  return {
    text: truncated ? text.slice(0, config.MAX_CHARS_PER_DOC) : text,
    truncated,
  };
}
