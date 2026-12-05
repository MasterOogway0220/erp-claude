import type { ModuleDoc } from "../types";

export const doc: ModuleDoc = {
  slug: "mtc",
  title: "Mill Test Certificates (MTC)",
  group: "Quality",
  summary:
    "Keeping the certificates that prove what each batch of steel is made of, and issuing the company's own test certificates to clients.",
  purpose: [
    "An {{MTC|MTC (mill test certificate)}} is the steel mill's statement of what a {{heat}} of steel contains and how strong it is: its chemical composition and its mechanical properties such as tensile and yield strength. The heat number is stamped on the pipe, so the certificate and the physical pipe can always be matched. Clients will not accept material without it.",
    "The ERP handles certificates in two directions. The MTC Repository holds certificates received from mills and vendors, linked to the purchase order, goods receipt and stock line they belong to, with a verification status. MTC Certificates are the company's own certificates issued to a client for the material supplied, typically of type 3.1 (issued by the manufacturer's inspection) or 3.2 (also countersigned by an independent inspector).",
    "To make an issued certificate checkable, the Material Spec Master records, for each material grade (for example an {{ASTM}} grade), which chemical elements and mechanical properties apply and their permitted ranges. Results on a certificate are entered against that specification.",
  ],
  whoUsesIt: "The quality team. Stores staff record MTC numbers at goods receipt. Sales and dispatch rely on certificates for the client's document pack.",
  screens: [
    { name: "MTC Repository", path: "/quality/mtc", what: "Certificates received from mills and vendors, searchable by MTC or heat number, with a verification status of pending, verified or discrepant. New entries at `/quality/mtc/create`." },
    { name: "MTC Certificates", path: "/quality/mtc/certificates", what: "The company's own certificates issued to clients, with their status and revision." },
    { name: "Create MTC", path: "/quality/mtc/certificates/create", what: "Build a certificate: client, PO or quotation reference, material specification, and items with sizes ({{OD}} and {{WT}}), quantity and heat number." },
    { name: "Material Spec Master", path: "/quality/mtc/material-specs", what: "Per material grade: the chemical elements, mechanical properties and impact properties that apply and their permitted ranges, plus default notes." },
  ],
  flow: [
    {
      title: "A mill certificate arrives with material",
      plain:
        "When material is received, the MTC number and date are recorded on the goods receipt and carried onto the stock line. The certificate itself can be added to the repository with its file, linked to the purchase order, receipt and stock.",
      technical: "`GRNItem.mtcNo/mtcDate/mtcType` copy to `InventoryStock`. Repository rows are `MTCDocument`, created with `POST /api/quality/mtc`.",
    },
    {
      title: "The certificate is checked",
      plain:
        "Quality compares the certificate to the material and the order, and marks it verified, or discrepant if something does not match. It cannot be marked verified unless the file is attached.",
      technical: "`PATCH /api/quality/mtc/[id]` accepts `PENDING`, `VERIFIED`, `DISCREPANT` and refuses `VERIFIED` without a `filePath`. The change is audited.",
    },
    {
      title: "Material grades are set up once",
      plain:
        "For each grade the company supplies, the Material Spec Master lists which elements (carbon, manganese, chromium and so on) and properties apply and their allowed minimum and maximum.",
      technical: "`MTCMaterialSpec` with `MTCChemicalElement`, `MTCMechanicalProperty`, `MTCImpactProperty`.",
    },
    {
      title: "A certificate for the client is created",
      plain:
        "The team creates a certificate against a client PO or a quotation, chooses the material specification and lists the items with their sizes, quantities and heat numbers. The applicable test rows are laid out from the specification.",
      technical: "`POST /api/mtc/certificates` creates `MTCCertificate` and `MTCCertificateItem` rows with chemical, mechanical and impact result rows, numbered by `generateDocumentNumber()`.",
    },
    {
      title: "Results are entered",
      plain:
        "Measured values are entered for each item. Because the specification holds the permitted range, an out-of-range value can be spotted rather than merely stored.",
    },
    {
      title: "Finalise, print, revise",
      plain:
        "A finished certificate is finalised and printed as a {{PDF}}. A correction later produces a revision with an incremented revision number rather than silently changing the issued one.",
      technical: "Status `DRAFT -> FINALIZED`, then `REVISED` (increments `revision`) or `CANCELLED`. PDF from `/api/mtc/certificates/[id]/pdf`, rendered with `@react-pdf/renderer`.",
    },
  ],
  data: [
    { model: "MTCDocument", plain: "A certificate received from a mill or vendor: MTC number, heat, file, links to PO, GRN and stock, verification status." },
    { model: "MTCMaterialSpec", plain: "One material grade and its element and property definitions with permitted ranges." },
    { model: "MTCCertificate", plain: "A certificate the company issues: client, reference (PO or quotation), specification, status and revision." },
    { model: "MTCCertificateItem", plain: "A line on that certificate: description, sizes, quantity, heat number, client item code, and its chemical, mechanical and impact results." },
    { model: "MTCNoteMaster", plain: "Reusable standard notes that can be added to certificates." },
    { model: "HeatMTCDocument", plain: "A mill certificate file attached to a heat during inspection preparation." },
  ],
  rules: [
    { plain: "A received certificate cannot be marked verified without its file attached." },
    { plain: "Results are recorded against the grade's specification so an out-of-range value can be detected." },
    { plain: "An issued certificate is revised, not overwritten: each revision increments the revision number." },
    { plain: "Certificates are issued per heat; one certificate can cover several items that share a heat." },
  ],
  connections: [
    { slug: "inventory", how: "Each stock line carries the MTC number and date of its heat, recorded at goods receipt." },
    { slug: "quality", how: "Mill certificates are attached to heats during inspection preparation and offered to the TPI agency." },
    { slug: "dispatch-finance", how: "Certificates are compiled into the dispatch dossier the client receives." },
    { slug: "quotations", how: "A certificate can be issued against a quotation as well as against a PO." },
  ],
  gaps: [
    "The certificate screen has an \"Auto Generate Results\" button that fills the result fields with random values inside the specification's permitted range, and the create screen can generate a heat number from the date plus a random suffix. Neither produces real measurements or real heat numbers. Whether these should stay, be restricted to demos, or be removed is a business decision; a certificate given to a client must carry actual test values and the actual heat.",
    "The MTC Repository routes are not filtered by company; they are reached through parent records and are flagged in the code docs for review.",
    "The rule that an MTC must be attached at goods receipt exists in code but is not called, so receipts can be saved without one.",
  ],
  technical: [
    {
      heading: "Two route families",
      body: [
        "`/api/quality/mtc` is the repository of received certificates (`MTCDocument`). It is not company-scoped.",
        "`/api/mtc/*` is issuing: `certificates`, `material-specs` and `notes`, all company-scoped. Certificate and spec updates use delete-and-recreate for child rows inside a transaction, so omitted fields are lost.",
        "`POST /api/mtc/certificates/[id]/generate-results` fills chemical, mechanical and impact results with `randomInRange(min, max)` per spec row and computes derived values (F1, CEQ, carbon equivalent) from them, then writes an audit row saying \"Auto-generated test results\".",
      ],
      files: [
        "src/app/api/quality/mtc/route.ts",
        "src/app/api/quality/mtc/[id]/route.ts",
        "src/app/api/mtc/certificates/route.ts",
        "src/app/api/mtc/certificates/[id]/route.ts",
        "src/app/api/mtc/certificates/[id]/generate-results/route.ts",
        "src/app/api/mtc/certificates/[id]/pdf/route.tsx",
        "src/app/api/mtc/material-specs/route.ts",
        "src/lib/pdf/mtc-certificate-pdf.tsx",
      ],
    },
  ],
};
