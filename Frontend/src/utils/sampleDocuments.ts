/**
 * Synthetic sample documents for instant client-side demonstration.
 * Contains intentional cross-document discrepancies and missing fields.
 */
export function createSampleDocuments(): File[] {
  const applicationForm = [
    "Company Name: Northstar Logistics Ltd",
    "Registration Number: REG-884210",
    "Registered Address: 42 Harbour Road, Bristol, BS1 4QA",
    "Annual Revenue: $4,850,000",
    "Net Profit: $620,000",
    "Operating Licence: LIC-UK-9042",
    "Licence Expiry: 2027-09-30",
    "Primary Contact: Priya Sharma",
  ].join("\n");

  const financialsCsv = [
    "Company Name,Registration Number,Annual Revenue,Net Profit,Fiscal Year,Auditor",
    'Northstar Logistics Ltd,REG-884210,"$4,320,000","$540,000",FY2025,Veritas Audit LLP',
  ].join("\n");

  const licenceExtract = [
    "Company Name: Northstar Logistics Limited",
    "Registration Number: REG-884210",
    "Registered Address: 18 Victoria Street, Bristol, BS1 6AA",
    "Operating Licence: LIC-UK-9042",
    "Licence Expiry: 2026-12-31",
    "Compliance Status: Active - Pending Address Update",
  ].join("\n");

  return [
    new File([applicationForm], "application_form.txt", {
      type: "text/plain",
      lastModified: 1700000001000,
    }),
    new File([financialsCsv], "audited_financials.csv", {
      type: "text/csv",
      lastModified: 1700000002000,
    }),
    new File([licenceExtract], "licence_registry.txt", {
      type: "text/plain",
      lastModified: 1700000003000,
    }),
  ];
}
