import type { ModuleDoc } from "../types";

export const doc: ModuleDoc = {
  slug: "ncr",
  title: "Non-Conformance Reports (NCR)",
  group: "Quality",
  summary:
    "Recording material that does not meet requirements, finding out why, deciding what to do with it, and proving the problem was dealt with.",
  purpose: [
    "An {{NCR|NCR (non-conformance report)}} is the formal record that something did not meet the requirement: wrong dimensions, chemistry out of range, poor surface, missing or wrong paperwork. Quality systems and auditors expect every such problem to be recorded, investigated and closed with evidence.",
    "Each NCR is tied, where possible, to the exact {{heat}}, stock line, goods receipt, {{PO|purchase order}} and vendor involved. That makes it possible to see which vendors cause problems and to keep the affected material out of client orders.",
    "The NCR does not stop at the complaint. Before it can be closed it must say what caused the problem (root cause), what was done about it (corrective action), what will stop it happening again (preventive action), and what happens to the material (the disposition).",
  ],
  whoUsesIt: "The quality team raises and works NCRs. Management verifies that closed NCRs were really resolved.",
  screens: [
    { name: "NCR Register", path: "/quality/ncr", what: "All NCRs with status, type, heat and vendor." },
    { name: "New NCR", path: "/quality/ncr/create", what: "Raise an NCR by hand: pick the stock line by heat number, choose the type (dimensional, chemical, mechanical, surface, documentation, other) and describe the problem." },
    { name: "NCR detail", path: "/quality/ncr/[id]", what: "Work the NCR through investigation, corrective action, closure and verification." },
  ],
  flow: [
    {
      title: "An NCR is opened",
      plain:
        "Most NCRs are opened automatically when an incoming inspection fails: the system creates one linked to the heat, stock, purchase order and vendor. Anyone can also raise one by hand from the register.",
      technical: "Auto-created in `POST /api/quality/inspections` with `nonConformanceType: INCOMING_MATERIAL`, status `OPEN`. Manual creation via `POST /api/quality/ncr`.",
    },
    {
      title: "Investigation",
      plain: "Quality looks into the problem. The NCR moves to under investigation.",
    },
    {
      title: "Corrective action",
      plain: "Once the cause is understood and action is under way, the NCR moves to corrective action in progress.",
    },
    {
      title: "Closure with full answers",
      plain:
        "An NCR can only be closed when root cause, corrective action, preventive action and disposition are all filled in. The disposition says what happens to the material: return it to the vendor, rework it, scrap it, or use it as it is.",
      technical: "Closing from any state other than `CORRECTIVE_ACTION_IN_PROGRESS` returns 400, as does closing with any of the four fields missing. Disposition enum: `RETURN_TO_VENDOR`, `REWORK`, `SCRAP`, `USE_AS_IS`.",
    },
    {
      title: "Verification by management",
      plain:
        "A closed NCR is finally verified, confirming the fix worked. Only management (or the platform super admin) can do this.",
      technical: "`VERIFIED` requires status `CLOSED` and session role `MANAGEMENT` or `SUPER_ADMIN`; otherwise 403. This is a real role check, unlike most of the ERP.",
    },
    {
      title: "Patterns are reported",
      plain: "The NCR analysis report groups NCRs so recurring problems and problem vendors stand out.",
      technical: "`GET /api/reports/ncr-analysis`.",
    },
  ],
  data: [
    { model: "NCR", plain: "The report: number and date, linked heat, stock, GRN line, PO and vendor, type, description, root cause, corrective and preventive action, disposition, status, target closure date, responsible person, and who closed and verified it." },
    { model: "InventoryStock", plain: "The stock line the NCR is about; a failed inspection marks it rejected." },
    { model: "Inspection", plain: "The failed inspection that triggered an automatic NCR." },
  ],
  rules: [
    {
      plain: "Status can only move forward one step at a time: open, under investigation, corrective action in progress, closed, verified.",
      technical: "Transition map in `src/app/api/quality/ncr/[id]/route.ts`.",
    },
    { plain: "Closing requires root cause, corrective action, preventive action and disposition." },
    { plain: "Only management or the super admin can verify a closed NCR." },
    { plain: "A failed incoming inspection always opens an NCR; nobody has to remember." },
  ],
  connections: [
    { slug: "quality", how: "Failed inspections open NCRs automatically." },
    { slug: "inventory", how: "The rejected stock line is linked to the NCR by heat." },
    { slug: "purchase", how: "The NCR records the purchase order and vendor, which feeds vendor performance." },
    { slug: "reports", how: "The NCR analysis report summarises NCRs by type and vendor." },
  ],
  gaps: [
    "Choosing a disposition is recorded only. Picking \"return to vendor\" or \"scrap\" does not itself move or write off the stock; that has to be done separately.",
    "The schema has a field for evidence files, but the screens do not offer an evidence upload today.",
  ],
  technical: [
    {
      heading: "Routes",
      body: [
        "`/api/quality/ncr` (GET list, POST create) and `/api/quality/ncr/[id]` (GET, PATCH). Both company-scoped, numbered with `generateDocumentNumber(\"NCR\")`, and audited.",
      ],
      files: [
        "src/app/api/quality/ncr/route.ts",
        "src/app/api/quality/ncr/[id]/route.ts",
        "src/app/api/quality/inspections/route.ts",
        "src/app/api/reports/ncr-analysis/route.ts",
      ],
    },
  ],
};
