// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import App from "./App";
import { WorkbenchProvider } from "./context/WorkbenchContext";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderApp() {
  render(
    <WorkbenchProvider>
      <App />
    </WorkbenchProvider>
  );
  // applyAccept: false lets tests send a file the picker would normally block
  return userEvent.setup({ applyAccept: false });
}

test("rejects unsupported and empty files with clear messages", async () => {
  const user = renderApp();
  await user.upload(screen.getByLabelText("Choose documents"), [
    new File(["x"], "photo.png", { type: "image/png" }),
    new File([], "empty.txt", { type: "text/plain" }),
  ]);

  expect(screen.getByText("Only PDF, TXT and CSV files are supported.")).toBeTruthy();
  expect(screen.getByText("This file is empty.")).toBeTruthy();
});

test("skips duplicate uploads with a notice", async () => {
  const user = renderApp();
  const file = new File(["Revenue: 100"], "company.txt", {
    type: "text/plain",
    lastModified: 1000,
  });

  await user.upload(screen.getByLabelText("Choose documents"), file);
  await user.upload(screen.getByLabelText("Choose documents"), file);

  expect(screen.getByText("Skipped duplicate file: company.txt")).toBeTruthy();
  expect(screen.getAllByText(/company\.txt \(/).length).toBe(1);
});

test("compares multiple documents, renders comparison table, and copies output", async () => {
  const user = renderApp();
  const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
  const docA = new File(
    ["Company: Acme Corp\nRevenue: 100000\nLicence: LIC-001"],
    "application.txt",
    { type: "text/plain", lastModified: 1 }
  );
  const docB = new File(
    ["Company: Acme Corp\nRevenue: 120000"],
    "financials.txt",
    { type: "text/plain", lastModified: 2 }
  );

  await user.upload(screen.getByLabelText("Choose documents"), [docA, docB]);
  await user.type(
    screen.getByLabelText("What should be analysed?"),
    "Compare revenue and licence details"
  );
  await user.click(screen.getByRole("button", { name: "Analyse documents" }));

  // Individual ingestion and structured comparison table appear
  expect(await screen.findByText("Structured comparison table")).toBeTruthy();
  expect(screen.getByText("Individual document ingestion")).toBeTruthy();
  expect(screen.getByText("Mismatch in Revenue")).toBeTruthy();
  expect(screen.getByText("Missing Licence")).toBeTruthy();

  // Provenance quotes exist
  expect(screen.getAllByText("application.txt", { selector: "summary" }).length).toBeGreaterThan(0);
  expect(screen.getAllByText("financials.txt", { selector: "summary" }).length).toBeGreaterThan(0);

  // Switch to findings table view
  await user.click(screen.getByRole("button", { name: "Show findings table" }));
  expect(screen.getByRole("button", { name: "Show cards" })).toBeTruthy();

  // Copy CSV works
  await user.click(screen.getByRole("button", { name: "Copy CSV" }));
  expect(writeText).toHaveBeenCalledTimes(1);
  expect(writeText.mock.calls[0][0]).toContain("Mismatch in Revenue");
  expect(screen.getByText("Copied")).toBeTruthy();
});

test("loads synthetic sample documents and analyses discrepancies", async () => {
  const user = renderApp();
  await user.click(screen.getByRole("button", { name: "Load sample docs" }));

  expect(screen.getByText(/application_form\.txt/)).toBeTruthy();
  expect(screen.getByText(/audited_financials\.csv/)).toBeTruthy();
  expect(screen.getByText(/licence_registry\.txt/)).toBeTruthy();

  await user.click(screen.getByRole("button", { name: "Analyse documents" }));
  expect(await screen.findByText("Structured comparison table")).toBeTruthy();
  expect(screen.getByText("Mismatch in Annual Revenue")).toBeTruthy();
});
