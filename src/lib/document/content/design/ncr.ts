import type { ModuleDesign } from "../types";

export const design: ModuleDesign = {
  slug: "ncr",
  hld: {
    nodes: [
      { id: "qa", label: "Quality team", sub: "Investigates and closes", kind: "person", col: 0, row: 1, plain: "The people who look into each problem, record the cause and the fix, and close the report." },
      { id: "mgmt", label: "Management", sub: "Verifies the fix", kind: "person", col: 0, row: 2, plain: "Only management, or the platform super admin, can give the final sign-off that a closed report's fix actually worked." },
      { id: "inspection", label: "Quality inspection", sub: "Incoming material", kind: "module", col: 1, row: 0, plain: "When an incoming inspection fails, an {{NCR}} is opened automatically, linked to the {{heat}}, stock line, purchase order and vendor." },
      { id: "screens", label: "NCR screens", sub: "Register, new, detail", kind: "screen", col: 1, row: 1, plain: "The register of all reports, a form to raise one by hand, and a detail page that walks it through investigation, corrective action, closure and verification." },
      { id: "ncr", label: "Non-conformance", sub: "One fixed path to closure", kind: "logic", col: 2, row: 1, plain: "Moves each report forward one step at a time: open, under investigation, corrective action in progress, closed, verified. It cannot close until root cause, corrective action, preventive action and disposition are all filled in." },
      { id: "data", label: "NCR records", sub: "With heat, PO and vendor", kind: "data", col: 3, row: 1, plain: "Each report with its number, type, description, the four closure answers, target date, responsible person, and who closed and verified it." },
      { id: "stock", label: "Inventory", sub: "Rejected stock", kind: "module", col: 3, row: 0, plain: "The rejected stock line the report is about. Choosing a disposition (return to vendor, rework, scrap, use as is) is recorded only; the stock has to be moved separately." },
      { id: "report", label: "NCR analysis report", sub: "Patterns by type and vendor", kind: "output", col: 3, row: 2, plain: "Groups reports so recurring problems and problem vendors stand out, which feeds vendor performance." },
    ],
    edges: [
      { from: "inspection", to: "ncr", label: "opens automatically" },
      { from: "qa", to: "screens", label: "works reports in" },
      { from: "mgmt", to: "screens", label: "verifies in" },
      { from: "screens", to: "ncr", label: "moves forward" },
      { from: "ncr", to: "data", label: "keeps" },
      { from: "data", to: "stock", label: "points at" },
      { from: "data", to: "report", label: "are summarised in" },
    ],
  },
  lld: {
    nodes: [
      { id: "pages", label: "NCR pages", sub: "/quality/ncr", kind: "screen", col: 0, row: 1, plain: "Register, create form (pick a stock line by heat, choose the type, describe the problem) and the detail page.", files: ["src/app/(dashboard)/quality/ncr/page.tsx", "src/app/(dashboard)/quality/ncr/create", "src/app/(dashboard)/quality/ncr/[id]"] },
      { id: "listApi", label: "POST /api/quality/ncr", sub: "and GET list", kind: "api", col: 1, row: 1, plain: "Lists the company's reports and raises a new one by hand.", technical: "List filtered by `companyFilter(companyId)` and capped by `takeFrom`. New reports start `OPEN`, numbered by `generateDocumentNumber(\"NCR\", companyId)`, and audited.", files: ["src/app/api/quality/ncr/route.ts"] },
      { id: "patchApi", label: "PATCH /api/quality/ncr/[id]", sub: "status transitions", kind: "api", col: 1, row: 2, plain: "Saves investigation answers and moves the report one step forward. Refuses to close without all four answers, and refuses verification from anyone but management.", technical: "Transition map `OPEN -> UNDER_INVESTIGATION -> CORRECTIVE_ACTION_IN_PROGRESS -> CLOSED -> VERIFIED`. Close needs `rootCause`, corrective and preventive action and `disposition` (400 otherwise). `VERIFIED` needs role `MANAGEMENT` or `SUPER_ADMIN` (403 otherwise), a real role check unlike most of the ERP.", files: ["src/app/api/quality/ncr/[id]/route.ts"] },
      { id: "inspApi", label: "POST /api/quality/inspections", sub: "auto-open on FAIL", kind: "api", col: 1, row: 0, plain: "When an inspection fails, this route opens the NCR itself, so nobody has to remember to.", technical: "Creates `NCR` with `nonConformanceType: \"INCOMING_MATERIAL\"` and status `OPEN`, numbered from the same `NCR` series.", files: ["src/app/api/quality/inspections/route.ts"] },
      { id: "numbering", label: "generateDocumentNumber()", sub: "NCR series", kind: "logic", col: 2, row: 0, plain: "Hands out the next NCR number for the company, whether the report was raised by hand or automatically.", files: ["src/lib/document-numbering.ts"] },
      { id: "audit", label: "createAuditLog()", sub: "who changed what", kind: "logic", col: 2, row: 2, plain: "Records every creation and status change so the history of each report can be checked later.", files: ["src/lib/audit.ts"] },
      { id: "ncr", label: "NCR", sub: "table", kind: "data", col: 3, row: 1, plain: "The report with links to heat, stock, GRN line, purchase order and vendor, the closure answers and the people involved.", technical: "Disposition enum `RETURN_TO_VENDOR`, `REWORK`, `SCRAP`, `USE_AS_IS`. `evidencePaths` exists but no screen uploads to it." },
      { id: "analysis", label: "GET /api/reports/ncr-analysis", sub: "report", kind: "api", col: 3, row: 2, plain: "Summarises reports by type and vendor for the NCR analysis screen.", files: ["src/app/api/reports/ncr-analysis/route.ts", "src/app/(dashboard)/reports/ncr-analysis/page.tsx"] },
    ],
    edges: [
      { from: "pages", to: "listApi", label: "raises and lists with" },
      { from: "pages", to: "patchApi", label: "advances with" },
      { from: "listApi", to: "numbering", label: "numbers with" },
      { from: "inspApi", to: "numbering", label: "numbers with" },
      { from: "inspApi", to: "ncr", label: "opens" },
      { from: "listApi", to: "ncr", label: "writes" },
      { from: "patchApi", to: "ncr", label: "updates" },
      { from: "patchApi", to: "audit", label: "logs to" },
      { from: "analysis", to: "ncr", label: "reads" },
    ],
  },
  themes: [
    {
      id: "first-build",
      title: "Raising and closing NCRs",
      summary: "The first version added the NCR register, opened a report automatically when an incoming inspection failed, and walked each report through a fixed sequence of statuses to closure, numbered from its own series.",
      commits: ["b2b329dc0b", "db2f2cf48b", "22953c2728", "5270e01686", "63c094cf6c", "c2b424b15b", "e64223fc70", "566b7a491e", "f6f6863f7a"],
    },
    {
      id: "corrective-action",
      title: "Corrective action tracking and analysis",
      summary: "User testing asked for a responsible person, a target closure date and a named verifier on each report, and for charts on the NCR analysis dashboard so recurring problems stand out.",
      commits: ["4c2947564a", "bf2eab318e", "4ad2dd4e93"],
    },
    {
      id: "roles",
      title: "Who may verify",
      summary: "As roles were reorganised (the old admin became super admin, a company admin was added) the approval and verification checks on NCRs were updated to match.",
      commits: ["7768548b2d", "a156d24ac2", "811998886f"],
    },
    {
      id: "form-fixes",
      title: "Form fixes",
      summary: "Broken dropdowns on the create form were fixed as part of a sweep across every create and edit page.",
      commits: ["8599994351", "f54873e003"],
    },
    {
      id: "speed",
      title: "Faster screens",
      summary: "The NCR register and detail moved to the shared cache, the list was capped at the newest 500 rows, and a missing date no longer crashes the page.",
      commits: ["206a270020", "d18910d609", "aef8d7d087", "8687801aba"],
    },
    {
      id: "wider-work",
      title: "Changes from wider work",
      summary: "Build and API follow-ups from a security pass touched the NCR screens, and this documentation was added.",
      commits: ["817ee3fad0", "99c1649159"],
    },
  ],
};
