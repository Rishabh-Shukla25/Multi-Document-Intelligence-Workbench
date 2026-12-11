import type { Finding } from "../../types";

export default function StatsBar({ findings }: { findings: Finding[] }) {
  const count = (c: Finding["category"]) =>
    findings.filter((f) => f.category === c).length;
  const facts = findings.filter((f) => f.kind === "fact").length;
  const interpretations = findings.filter(
    (f) => f.kind === "interpretation",
  ).length;

  return (
    <div className="kpi-grid">
      <div className="kpi-card">
        <span className="kpi-label">Total Findings</span>
        <strong className="kpi-value">{findings.length}</strong>
      </div>
      <div className="kpi-card">
        <span className="kpi-label">Discrepancies</span>
        <strong className="kpi-value kpi-danger">{count("discrepancy")}</strong>
      </div>
      <div className="kpi-card">
        <span className="kpi-label">Missing Fields</span>
        <strong className="kpi-value kpi-warn">{count("missing")}</strong>
      </div>
      <div className="kpi-card">
        <span className="kpi-label">Verified Facts</span>
        <strong className="kpi-value kpi-success">{facts}</strong>
      </div>
      <div className="kpi-card">
        <span className="kpi-label">AI Interpretations</span>
        <strong className="kpi-value kpi-indigo">{interpretations}</strong>
      </div>
    </div>
  );
}
