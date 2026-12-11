import type { Finding } from "../../types";
import SourceBadge from "./SourceBadge";

const CATEGORY_LABEL: Record<Finding["category"], string> = {
  summary: "Summary",
  comparison: "Comparison",
  discrepancy: "Discrepancy",
  missing: "Missing",
  keyValue: "Key value",
};

export default function FindingsTable({ findings }: { findings: Finding[] }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Category</th>
            <th>Finding</th>
            <th>Detail</th>
            <th>Type</th>
            <th>Sources</th>
          </tr>
        </thead>
        <tbody>
          {findings.map((f) => (
            <tr key={f.id}>
              <td>
                <span className="cat-pill">{CATEGORY_LABEL[f.category]}</span>
              </td>
              <td className="attr-cell">{f.title}</td>
              <td>{f.detail}</td>
              <td>
                <span className={`kind-pill ${f.kind}`}>
                  {f.kind === "fact" ? "Extracted fact" : "AI interpretation"}
                </span>
              </td>
              <td>
                {f.sources.map((source, i) => (
                  <SourceBadge
                    key={`${source.documentId}-${i}`}
                    source={source}
                  />
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
