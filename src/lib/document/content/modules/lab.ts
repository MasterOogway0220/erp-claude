import type { ModuleDoc } from "../types";

export const doc: ModuleDoc = {
  slug: "lab",
  title: "Lab Letters and Lab Reports",
  group: "Quality",
  summary:
    "Sending material samples to an outside laboratory for testing, and recording the laboratory's results against the heat they belong to.",
  purpose: [
    "Some tests cannot be done in the warehouse. Chemical analysis, mechanical strength, impact (toughness at low temperature), hydro pressure and intergranular corrosion tests on stainless steel are done by an accredited external laboratory, sometimes with the client's {{TPI}} inspector watching.",
    "A lab letter is the company's formal request to the laboratory: which material (product, size, specification, {{heat}}, make, quantity), which tests, for which client and PO, and whether a TPI witness is required. It prints as a letter on the company letterhead.",
    "A lab report records what came back: the report type, heat, linked purchase order and stock line, the lab's own report file, test date and the result. These reports later go into the dispatch dossier as evidence for the client.",
  ],
  whoUsesIt: "The quality team.",
  screens: [
    { name: "Lab Letters", path: "/quality/lab-letters", what: "Register of letters sent to laboratories, with status: draft, sent to lab, results pending, completed." },
    { name: "Create Lab Letter", path: "/quality/lab-letters/create", what: "Pick the stock line or enter the material, choose the tests from the testing master, add lab name and address, and mark if a TPI witness is required." },
    { name: "Lab Reports", path: "/quality/lab-reports", what: "Results received from laboratories, by heat and report type." },
    { name: "Create Lab Report", path: "/quality/lab-reports/create", what: "Record a result: type, heat, PO, stock line, lab name, test date, pass, fail or pending, and upload the lab's report file." },
  ],
  flow: [
    {
      title: "Decide what must be tested",
      plain: "The order's quality plan, set during order processing, says which items need lab testing.",
    },
    {
      title: "Write the lab letter",
      plain:
        "The team creates a lab letter for the material, choosing tests from the company's testing types list. The letter carries the client, PO and whether the client's inspector will witness.",
      technical: "`POST /api/quality/lab-letters`. Selected test ids and names are stored as JSON strings in `testIds` / `testNames`, because the MariaDB adapter rejects bare arrays in those text columns.",
    },
    {
      title: "Print and send",
      plain: "The letter is printed as a {{PDF}} on the letterhead and sent with the samples. Its status is updated as it moves: sent to lab, results pending, completed.",
      technical: "`GET /api/quality/lab-letters/[id]/pdf`; status via `PATCH /api/quality/lab-letters/[id]`.",
    },
    {
      title: "Record the results",
      plain:
        "When the lab replies, a lab report is recorded against the heat with its type (chemical, mechanical, hydro, impact or IGC), the result and the lab's report file attached.",
      technical: "`POST /api/quality/lab-reports`. `LabReportType`: `CHEMICAL`, `MECHANICAL`, `HYDRO`, `IMPACT`, `IGC`. Result defaults to `PENDING`. The file is uploaded through `/api/upload` and stored in the database.",
    },
    {
      title: "Results reach the client",
      plain: "Lab reports for the dispatched heats are pulled into the dispatch dossier automatically.",
    },
  ],
  data: [
    { model: "LabLetter", plain: "The request to the lab: material details, heat, tests, lab name and address, client and PO, TPI agency and witness flag, status." },
    { model: "LabReport", plain: "A result from the lab: report type, heat, linked PO, GRN and stock line, lab name, test date, result and the uploaded file." },
    { model: "TestingMaster", plain: "The company's list of test types that can be chosen on a lab letter." },
  ],
  rules: [
    { plain: "Both documents get their own number per company and financial year." },
    { plain: "A lab report is always tied to a heat number, so it can be matched to the exact material later." },
    {
      plain: "Lab reports can be deleted, and deletion is permanent: the row is removed, though the deletion is written to the audit log.",
      technical: "`DELETE /api/quality/lab-reports/[id]` calls `prisma.labReport.delete`. The model has a `deletedAt` column that nothing uses.",
    },
  ],
  connections: [
    { slug: "quality", how: "Lab testing is one of the checks in the order's quality plan." },
    { slug: "masters", how: "Test types come from the Testing Types master; TPI agencies from the TPI Agencies master." },
    { slug: "mtc", how: "Measured values from the lab support the results on an issued certificate." },
    { slug: "dispatch-finance", how: "Lab reports are compiled into the dispatch dossier." },
  ],
  gaps: [
    "A failed lab report is recorded only. It does not reject the stock or open an NCR automatically, unlike a failed inspection.",
    "Lab letters are not linked to the lab reports that answer them; the connection is by heat number.",
  ],
  technical: [
    {
      heading: "Routes",
      body: [
        "Company-scoped CRUD under `/api/quality/lab-letters` and `/api/quality/lab-reports`, numbered with `generateDocumentNumber()` and audited.",
      ],
      files: [
        "src/app/api/quality/lab-letters/route.ts",
        "src/app/api/quality/lab-letters/[id]/pdf/route.tsx",
        "src/app/api/quality/lab-reports/route.ts",
        "src/app/api/quality/lab-reports/[id]/route.ts",
        "src/lib/pdf/lab-letter-pdf.tsx",
      ],
    },
  ],
};
