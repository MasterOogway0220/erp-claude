import type { ModuleDoc } from "../types";

export const doc: ModuleDoc = {
  slug: "quality",
  title: "Quality: Inspections and Release",
  group: "Quality",
  summary:
    "Proving material is what the client ordered before it can ship: planning inspections, inviting the client's inspector, recording results and releasing or rejecting stock.",
  purpose: [
    "In piping, material does not ship on trust. The client agrees a quality plan with the order (often called a QAP, quality assurance plan) saying what must be inspected and tested, where, and which independent {{TPI|third party inspection}} agency will witness it. Material that has not passed cannot be sold.",
    "This module carries that work. Incoming material is inspected and either released into usable stock or rejected. For client orders, the team collects the exact {{heat|heats}}, lengths and certificates of the material, sends the TPI agency an inspection offer, and records when the inspector has signed off.",
    "Certificates ({{MTC}}), non-conformance reports ({{NCR}}) and lab testing are large enough to have their own pages; this page covers inspections, QC release, inspection preparation, inspection offers and the quality requirements list.",
  ],
  whoUsesIt:
    "The quality control team and quality managers. Stores staff prepare material for inspection. Sales staff set the order's quality plan when processing the order.",
  screens: [
    { name: "Inspections", path: "/quality", what: "Register of inspections with their pass, fail or hold result." },
    { name: "New Inspection", path: "/quality/inspections/create", what: "Record an inspection of a stock line: each parameter measured (dimensions, chemistry, hydro test and so on) and its result." },
    { name: "QC Release", path: "/quality/qc-release/create", what: "The formal decision that moves inspected stock to accepted, rejected or hold." },
    { name: "Inspection Prep", path: "/quality/inspection-prep", what: "Collect, for each item, the heats, lengths, pieces, make and attached MTCs that will be offered for inspection." },
    { name: "Inspection Offers", path: "/quality/inspection-offers", what: "The offer letter to the TPI agency, with approval, sent and signed-off stages. Prints as a PDF." },
    { name: "Quality Requirements", path: "/quality/requirements", what: "A list of standard client quality requirements: whether inspection, testing or colour coding is needed, the agency, location and any plan document." },
  ],
  flow: [
    {
      title: "The order's quality plan is set",
      plain:
        "When a sales order is processed, the team records whether the order is inspected by the client's TPI agency or in house, where, and which tests each item needs (for example lab testing, {{NDT}}, PMI which confirms the alloy, visual and dimensional checks, and hydro pressure tests with a witness percentage).",
      technical:
        "QAP header fields live on `SalesOrder` with a `qap` prefix; per-item test flags on `OrderProcessingItem`. Validated by `normalizeQapInput` in `src/lib/quality/qap.ts`. Order-level regime `TPI_CLIENT_QA | INHOUSE_QA`.",
    },
    {
      title: "Incoming material is inspected",
      plain:
        "Each new stock line is checked. Every measured parameter is marked pass or fail. If any parameter fails, the whole inspection fails.",
      technical: "`POST /api/quality/inspections` stores `Inspection` and `InspectionParameter` rows. Overall result is FAIL if any parameter is FAIL.",
    },
    {
      title: "A failure is handled at once",
      plain:
        "A failed inspection immediately marks the stock as rejected, opens a non-conformance report automatically and raises an alert. A hold marks the stock as on hold. A pass leaves the stock waiting for formal release.",
      technical: "FAIL sets stock `REJECTED`, creates an `NCR` of type `INCOMING_MATERIAL` linked to the heat, PO and vendor, and raises a `FAILED_INSPECTION` alert. HOLD sets `HOLD`.",
    },
    {
      title: "QC releases the stock",
      plain:
        "For a passed inspection, a QC release records the final decision. Accept makes the stock available to reserve and sell.",
      technical: "`POST /api/quality/qc-release` only works on stock still `UNDER_INSPECTION`, and maps `ACCEPT | REJECT | HOLD` to the stock status inside a transaction.",
    },
    {
      title: "Material for a client order is prepared for inspection",
      plain:
        "For an order, the team builds an inspection prep: for each item, the exact heats being offered with their lengths, pieces, make and the mill certificates attached to each heat.",
      technical: "`InspectionPrep` -> `InspectionPrepItem` -> `HeatEntry` -> `HeatMTCDocument`. Created from a purchase order or a warehouse intimation.",
    },
    {
      title: "An inspection offer goes to the TPI agency",
      plain:
        "The prep (or a warehouse intimation) is turned into an inspection offer: the client PO, items, heats, quantity ready, proposed date and location. It is approved internally, sent, and finally marked when the TPI inspector has signed.",
      technical:
        "Offer status moves `DRAFT -> PENDING_APPROVAL -> APPROVED -> SENT -> INSPECTION_DONE` through actions on `PATCH /api/quality/inspection-offers/[id]`. Rejection sends it back to DRAFT with remarks. Printed by `/api/quality/inspection-offers/[id]/pdf`.",
    },
    {
      title: "Results travel with the goods",
      plain:
        "Inspection reports, TPI sign-offs, certificates and lab reports are later compiled into the dispatch dossier, the proof pack the client receives with the material.",
    },
  ],
  data: [
    { model: "Inspection", plain: "One inspection of a stock line, its overall result and its measured parameters (`InspectionParameter`)." },
    { model: "QCRelease", plain: "The formal accept, reject or hold decision for inspected stock." },
    { model: "InspectionPrep", plain: "The collection of heats, lengths and certificates being offered for one order, item by item." },
    { model: "HeatEntry", plain: "One heat within a prep item, with length, pieces, make and attached MTC files." },
    { model: "InspectionOffer", plain: "The offer to the TPI agency, its items and heats, and its approval and sign-off dates." },
    { model: "QualityRequirement", plain: "A reusable quality requirement: inspection, testing, colour coding, agency, location and plan document." },
  ],
  rules: [
    { plain: "Any failed parameter fails the whole inspection." },
    { plain: "A failed inspection rejects the stock and opens an NCR automatically; nobody has to remember to do it." },
    { plain: "Only stock still under inspection can be QC released, and only accepted stock can then be reserved." },
    {
      plain: "Inspection offers can only move forward through their stages: submit, approve, send, signed. Rejecting an offer requires written remarks.",
      technical: "Approve and reject check `MANAGER_ROLES` in `src/lib/rbac.ts`, but that list currently contains every role (opened up by owner request), so in practice any user can approve.",
    },
    {
      plain: "Inspection is decided for the whole order; testing is decided per item. A line shows \"not applicable\" rather than \"done\" when nothing is required, so nobody mistakes a gap for a completed check.",
    },
    { plain: "Witness percentages are stored as whole numbers, rounded from what was typed." },
  ],
  connections: [
    { slug: "inventory", how: "Inspection and QC release are what move stock to accepted, rejected or hold." },
    { slug: "ncr", how: "A failed inspection opens an NCR automatically." },
    { slug: "mtc", how: "Mill certificates are attached to heats during inspection prep, and the company's own certificates are issued after release." },
    { slug: "lab", how: "Tests that need a laboratory are requested by lab letter and recorded as lab reports." },
    { slug: "orders", how: "The order's quality plan, set during order processing, decides what inspection and testing applies." },
    { slug: "dispatch-finance", how: "Inspection and TPI records are compiled into the dispatch dossier." },
    { slug: "masters", how: "TPI agencies and testing types come from master lists." },
  ],
  gaps: [
    "Role enforcement is switched off across the ERP and the manager role list has been opened to every role, so any logged-in user of the company can record inspections, release stock and approve inspection offers.",
    "Some quality detail routes (inspection prep, inspection offer, quality requirement by id) look a record up by id without also checking the active company. The code docs flag these for review.",
    "Inspection results feed the vendor performance report, but there is no automatic vendor rating stored on the vendor itself.",
  ],
  technical: [
    {
      heading: "Routes",
      body: [
        "All under `src/app/api/quality/`. Lists accept `?view=list` for a lighter shape and `pageSize` capped at 500.",
        "Inspection and QC release write inside `$transaction` with delete-and-recreate item updates, so a field the caller omits is lost.",
        "Uploads (inspection images, plan documents, MTC files) are stored in the database as `StoredFile` and served from `/api/files/<id>`; earlier versions wrote to a filesystem that Vercel wipes.",
      ],
      files: [
        "src/app/api/quality/inspections/route.ts",
        "src/app/api/quality/qc-release/route.ts",
        "src/app/api/quality/inspection-prep/route.ts",
        "src/app/api/quality/inspection-offers/[id]/route.ts",
        "src/app/api/quality/inspection-offers/[id]/pdf/route.tsx",
        "src/app/api/quality/requirements/route.ts",
      ],
    },
    {
      heading: "Quality plan helpers",
      body: [
        "`qap.ts` validates the plan, derives warehouse inspection and testing statuses (`PENDING` or `NA`) and pre-fills an inspection offer from it.",
        "`witness-percent.ts` rounds witness percentages because the live database silently truncated decimals into an integer column.",
      ],
      files: ["src/lib/quality/qap.ts", "src/lib/quality/witness-percent.ts", "src/lib/constants/order-processing.ts", "src/lib/storage/files.ts"],
    },
  ],
};
