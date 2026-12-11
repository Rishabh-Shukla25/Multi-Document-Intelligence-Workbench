import { useEffect, useRef, useState } from "react";
import type { ComparisonRow, Finding } from "../../types";

const label = (kind: Finding["kind"]) =>
  kind === "fact" ? "Extracted fact" : "AI interpretation";

const sourceText = (sources: Finding["sources"]) =>
  sources
    .map(
      (s) =>
        `${s.fileName}${s.page ? ` (page ${s.page})` : ""}${s.verified === false ? " [unverified]" : ""}: "${s.quote}"`,
    )
    .join("; ");

const cell = (value: string) => {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
};

const toText = (findings: Finding[], comparisonRows?: ComparisonRow[]) => {
  const findingLines = findings
    .map(
      (f) =>
        `[${f.category}] ${f.title} (${label(f.kind)})\n${f.detail}\nSources: ${sourceText(f.sources) || "none"}`,
    )
    .join("\n\n");

  if (!comparisonRows || comparisonRows.length === 0) return findingLines;

  const matrixLines = comparisonRows
    .map(
      (r) =>
        `[comparison:${r.status}] ${r.attribute} (${label(r.kind)}) -> ${Object.values(r.values).join(" | ")}`,
    )
    .join("\n");

  return `${findingLines}\n\n--- Structured Comparison ---\n${matrixLines}`;
};

const toCsv = (findings: Finding[]) =>
  [
    ["Category", "Title", "Detail", "Type", "Sources"],
    ...findings.map((f) => [
      f.category,
      f.title,
      f.detail,
      label(f.kind),
      sourceText(f.sources),
    ]),
  ]
    .map((row) => row.map(cell).join(","))
    .join("\n");

const toJson = (findings: Finding[], comparisonRows?: ComparisonRow[]) =>
  JSON.stringify(
    comparisonRows && comparisonRows.length > 0
      ? { findings, comparisonRows }
      : findings,
    null,
    2,
  );

type Props = {
  findings: Finding[];
  comparisonRows?: ComparisonRow[];
};

export default function CopyButton({ findings, comparisonRows }: Props) {
  const [message, setMessage] = useState("");
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Copied");
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setMessage(""), 2500);
    } catch {
      setMessage("Copy failed. Select the text and copy it manually.");
    }
  };

  return (
    <div className="copy-group">
      <button
        type="button"
        className="btn-outline"
        onClick={() => copy(toText(findings, comparisonRows))}
      >
        Copy text
      </button>
      <button
        type="button"
        className="btn-outline"
        onClick={() => copy(toCsv(findings))}
      >
        Copy CSV
      </button>
      <button
        type="button"
        className="btn-outline"
        onClick={() => copy(toJson(findings, comparisonRows))}
      >
        Copy JSON
      </button>
      {message && (
        <span role="status" className="copy-status">
          {message}
        </span>
      )}
    </div>
  );
}
