import type { Prose } from "./types";

/**
 * High-level and low-level system design content for /document/system and
 * /document/system/deep. Every claim here was checked against the code and
 * the docs/code explainers named in each `files` list; update both together.
 */

export interface DiagramNode {
  id: string;
  label: string;
  /** Short caption under the label. */
  sub: string;
  /** Grid placement: column 0..3, row 0..2. */
  col: number;
  row: number;
  plain: Prose;
  technical: Prose;
  files?: string[];
}

export interface DiagramEdge {
  from: string;
  to: string;
  label: string;
}

export const architectureNodes: DiagramNode[] = [
  {
    id: "browser",
    label: "People and their browsers",
    sub: "Sales, purchase, stores, QC, accounts",
    col: 0,
    row: 1,
    plain:
      "Everyone uses the ERP through a normal web browser on a laptop or phone. Nothing is installed. They log in with an email and password, and, when it is switched on, a six-digit code sent to their email.",
    technical:
      "React pages rendered by Next.js. Most screens are client components that fetch JSON from `/api/*` with TanStack Query. The session is a NextAuth JWT cookie.",
    files: ["src/app/(dashboard)/layout.tsx", "src/components/layout/sidebar.tsx", "src/components/providers/query-provider.tsx"],
  },
  {
    id: "app",
    label: "The ERP application",
    sub: "Next.js on Vercel (Mumbai region)",
    col: 1,
    row: 1,
    plain:
      "The program itself. It shows the screens, checks who is logged in, applies the business rules (numbering, stock checks, approvals) and decides what may be saved. It runs on Vercel, a hosting service that starts copies of the program on demand, close to India.",
    technical:
      "Next.js 16 App Router. About 210 route handlers under `src/app/api` follow one pattern: `checkAccess()` for session and company, then Prisma, then `NextResponse.json`. `vercel.json` pins region `bom1` and gives the PDF and email routes 60 s and 1 GB.",
    files: ["src/app/api", "src/lib/rbac.ts", "vercel.json", "src/middleware.ts"],
  },
  {
    id: "prisma",
    label: "Data access layer",
    sub: "Prisma ORM",
    col: 2,
    row: 1,
    plain:
      "A translator between the program and the database. The program asks for \"all open quotations for this company\" and this layer turns that into database language, safely.",
    technical:
      "Prisma 7 with the MariaDB driver adapter. `src/lib/prisma.ts` exports a router client: requests marked as sandbox go to a second client whose SQL is rewritten onto `sbx_*` tables. Schema in `prisma/schema.prisma` (115 models).",
    files: ["src/lib/prisma.ts", "prisma/schema.prisma", "src/lib/sandbox/router.ts"],
  },
  {
    id: "db",
    label: "Database",
    sub: "MariaDB on Hostinger",
    col: 3,
    row: 1,
    plain:
      "Where every record lives: customers, quotations, orders, stock, certificates, invoices, and also uploaded files. It is hosted separately from the application, on Hostinger.",
    technical:
      "MariaDB (MySQL compatible) on shared hosting. `prisma migrate dev` cannot run there because the shadow database is blocked, so migrations are written as SQL and applied with `migrate deploy`. Uploaded files are stored as rows (`StoredFile`), not on disk.",
    files: ["prisma/migrations", "src/lib/storage/files.ts"],
  },
  {
    id: "smtp",
    label: "Email",
    sub: "SMTP mail server",
    col: 1,
    row: 0,
    plain:
      "The ERP sends quotations, purchase orders, invoices, acceptance letters and login codes by email, with the PDF attached.",
    technical:
      "One nodemailer transport in `src/lib/mailer.ts`, configured from `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`. Sent emails are logged in per-document email log tables.",
    files: ["src/lib/mailer.ts"],
  },
  {
    id: "pdf",
    label: "PDF and print",
    sub: "Rendered inside the app",
    col: 2,
    row: 0,
    plain:
      "Quotations, purchase orders, invoices, packing lists, test certificates and the dispatch dossier are produced as PDF files in the company's printed format, ready to download, print or email.",
    technical:
      "PDF routes render React components with `@react-pdf/renderer` (`renderToBuffer`) from `src/lib/pdf/*-pdf.tsx`, inside the app. Until August 2026 they went through headless Chromium; that was removed. The `*-template.ts` HTML files still build some email bodies, and the stock issue slip can be returned as print-ready HTML via `print-wrapper.ts`.",
    files: ["src/lib/pdf", "src/app/api/quotations/[id]/pdf/route.tsx"],
  },
  {
    id: "cron",
    label: "Scheduled jobs",
    sub: "Vercel Cron",
    col: 1,
    row: 2,
    plain:
      "Two jobs run on their own every day: one reminds about supplier quotes that are overdue, the other resets the practice (sandbox) copy of the data overnight.",
    technical:
      "`vercel.json` crons: `/api/cron/rfq-reminders` at 03:30 UTC and `/api/cron/sandbox-refresh` at 21:30 UTC. Both require `Authorization: Bearer $CRON_SECRET`, compared in constant time.",
    files: ["vercel.json", "src/app/api/cron", "src/lib/auth/secret-equal.ts"],
  },
  {
    id: "sandbox",
    label: "Sandbox copy",
    sub: "sbx_* tables, same database",
    col: 3,
    row: 2,
    plain:
      "A full practice copy of the data. The demo login works only on this copy, so training and demos never change real records.",
    technical:
      "Every real table has an `sbx_` twin, rebuilt nightly or on demand. SQL from a sandbox request that still names a real table is refused before it is sent.",
    files: ["src/lib/sandbox/README.md", "src/lib/sandbox/rewrite.ts", "src/lib/sandbox/refresh.ts"],
  },
];

export const architectureEdges: DiagramEdge[] = [
  { from: "browser", to: "app", label: "HTTPS pages and JSON" },
  { from: "app", to: "prisma", label: "queries" },
  { from: "prisma", to: "db", label: "SQL" },
  { from: "app", to: "smtp", label: "emails" },
  { from: "app", to: "pdf", label: "documents" },
  { from: "cron", to: "app", label: "daily calls" },
  { from: "prisma", to: "sandbox", label: "sandbox SQL" },
];

export interface ChainStep {
  id: string;
  label: string;
  /** Who produces it. */
  side: "customer" | "us" | "supplier";
  plain: Prose;
  module: string;
}

/** The order-to-cash and procure-to-pay chain, in the order documents are raised. */
export const documentChain: ChainStep[] = [
  { id: "enquiry", label: "Enquiry", side: "customer", module: "quotations", plain: "A customer asks for a price on a list of pipes, fittings or flanges. It is recorded against the customer and becomes the start of a quotation." },
  { id: "tender", label: "Tender (instead of an enquiry)", side: "customer", module: "tenders", plain: "Large buyers publish a {{tender}}. The ERP tracks it, its items and documents, and the bid we submit." },
  { id: "quotation", label: "Quotation", side: "us", module: "quotations", plain: "Our priced offer. It can be revised many times; every {{revision}} is kept, and the one the customer accepts is the one that matters." },
  { id: "client-po", label: "Client PO", side: "customer", module: "client-po", plain: "The customer's own purchase order to us. It is registered and checked against our quotation." },
  { id: "acceptance", label: "PO Acceptance", side: "us", module: "po-acceptance", plain: "Our formal letter accepting the customer's order, with committed delivery dates." },
  { id: "order", label: "Order", side: "us", module: "orders", plain: "The internal sales order that everything downstream hangs off: stock reservation, purchase, inspection and dispatch." },
  { id: "pr", label: "Purchase Requisition", side: "us", module: "purchase", plain: "When stock is short, a {{PR}} asks the purchase team to buy the missing material." },
  { id: "rfq", label: "RFQ", side: "us", module: "purchase", plain: "A request for quotation sent to several suppliers at once." },
  { id: "cs", label: "Comparative Statement", side: "us", module: "purchase", plain: "Supplier offers side by side, ranked {{L1}}, L2, L3 by price, to pick a supplier." },
  { id: "po", label: "Purchase Order", side: "us", module: "purchase", plain: "Our order to the chosen supplier." },
  { id: "grn", label: "GRN", side: "supplier", module: "inventory", plain: "{{GRN|Goods Receipt Note}}: material arrives at our warehouse and is counted in, with its {{heat}} numbers." },
  { id: "inspection", label: "Inspection and MTC", side: "us", module: "quality", plain: "Received material is checked against its {{MTC}} and the customer's requirements, sometimes witnessed by a {{TPI}} agency." },
  { id: "dispatch", label: "Packing list and Dispatch", side: "us", module: "dispatch-finance", plain: "Accepted material is packed, listed piece by piece and sent to the customer with its certificates." },
  { id: "invoice", label: "Invoice", side: "us", module: "dispatch-finance", plain: "The tax {{invoice}} for what was dispatched." },
  { id: "payment", label: "Payment", side: "customer", module: "dispatch-finance", plain: "The customer's payment, recorded against the invoice and reconciled with the bank." },
];

export interface LifecycleStep {
  title: string;
  plain: Prose;
  technical: Prose;
}

/** What happens between a click and a saved record. */
export const requestLifecycle: LifecycleStep[] = [
  {
    title: "The screen sends a request",
    plain: "When someone presses Save, the page sends the form's contents to the application.",
    technical: "Client components call `fetch('/api/<module>/...')`, usually through a TanStack Query mutation. Lists are paged (`src/lib/pagination.ts`).",
  },
  {
    title: "The gatekeeper marks it",
    plain: "Before anything else, a gatekeeper looks at the request. If it comes from the demo login it is labelled so it can only touch the practice copy.",
    technical: "`src/middleware.ts` runs on every `/api/*` path. It strips any client-sent `x-erp-sandbox` header and sets it only from a verified sandbox JWT. Page routes are redirected to `/login` when there is no session.",
  },
  {
    title: "Who is asking, and for which company",
    plain: "The application checks the person is logged in and works out which company they belong to, so they only see that company's records.",
    technical: "`checkAccess(module, action)` in `src/lib/rbac.ts`: `getServerSession`, the sandbox backstop, then `getActiveCompanyId`. Role checks are disabled by owner decision (2026-07-16): any logged-in user may call any endpoint. `companyFilter(companyId)` is spread into each query's `where`.",
  },
  {
    title: "Business rules",
    plain: "The rules run: is the data complete, is there enough stock, is the number next in line, is the document in a state that allows this change.",
    technical: "Validation with zod schemas (`src/lib/validators`), helpers in `src/lib/business-logic`, `src/lib/calc`. Multi-step writes run inside `prisma.$transaction`; numbers come from `generateDocumentNumber(type, companyId, tx)`.",
  },
  {
    title: "Saved, and written in the log",
    plain: "The record is saved in the database and an entry goes into the audit log: who did what, and when.",
    technical: "Prisma writes through the router client. `createAuditLog` (`src/lib/audit.ts`) records CREATE/UPDATE/DELETE and similar actions in `AuditLog`.",
  },
  {
    title: "The screen updates",
    plain: "The application replies, and the screen shows the saved document with its new number.",
    technical: "`NextResponse.json(...)`; errors return a generic message with a status code. TanStack Query invalidates and refetches the affected lists.",
  },
];

export interface DeepTopic {
  id: string;
  title: string;
  plain: Prose[];
  technical: Prose[];
  files: string[];
  /** Module page with the full story, when there is one. */
  module?: string;
}

export const deepTopics: DeepTopic[] = [
  {
    id: "auth",
    title: "Logging in and sessions",
    module: "auth",
    plain: [
      "People log in with email and password. When the company switches it on, staff (not administrators) also type a six-digit code sent to their email. A login lasts at most 24 hours, then they must log in again.",
      "Every login and every change is recorded in the audit log.",
    ],
    technical: [
      "NextAuth credentials provider with JWT sessions (`src/lib/auth.ts`). The second factor is verified inside `authorize`, so posting straight to the callback cannot skip it. OTP is off unless `OTP_ENABLED=true`; ADMIN and SUPER_ADMIN are exempt. Codes live 10 minutes, 5 attempts, one resend per minute. `SESSION_ABSOLUTE_MS` is 24 hours regardless of activity.",
      "Unknown user, inactive user and wrong password all return the same \"Invalid credentials\", so the login form does not reveal which emails exist.",
    ],
    files: ["src/lib/auth.ts", "src/lib/auth/otp-policy.ts", "src/lib/auth/otp.ts", "src/app/(auth)/login"],
  },
  {
    id: "scoping",
    title: "Companies, roles and who can see what",
    module: "auth",
    plain: [
      "One installation serves several companies. Each record belongs to a company, and people only see their own company's records. The platform operator (super admin) can step into any company to support it.",
      "Honest status: per-role permissions exist on paper but are switched off by the owner's decision, so any logged-in employee can open every module their company's plan includes. Since December 2026 a record with no company is hidden from everyone rather than shown to all, and each company can be limited to the modules in its plan. A full check of every screen and a central safeguard are still in progress.",
    ],
    technical: [
      "`getActiveCompanyId(session)` returns the user's `companyId`; a SUPER_ADMIN uses the `activeCompanyId` cookie chosen in the platform console. `companyFilter(companyId)` returns `{ companyId }`, and since commit 4a80a7a a sentinel (`NO_COMPANY`) that matches nothing when there is no company, so a missing company fails closed instead of returning every company's rows. `checkAccess` also answers 403 for a module outside the company's `enabledModules`.",
      "Still open (platform spec, phase 4): auditing every by-id route, a central Prisma extension that injects `companyId` on the 58 company-owned models, a two-company leak test, and moving `TransporterMaster` and `FinancialYear` under each company.",
      "The one live role rule is `userWriteError`: only a SUPER_ADMIN may create or edit a SUPER_ADMIN. The sidebar `navSections` still carry role hints, but `src/lib/access/module-access.ts` has the matching disablement.",
    ],
    files: ["src/lib/rbac.ts", "src/lib/access/module-access.ts", "src/app/api/company/switch/route.ts", "docs/specs/platform-admin.md"],
  },
  {
    id: "numbering",
    title: "Document numbers",
    module: "numbering",
    plain: [
      "Every document gets the next number in its own series, for example `PO/2026-27/00042`. Numbers restart each Indian {{FY|financial year}} (April to March) and never repeat. Quotations and tenders share one series that looks like `NPS/26/15213`.",
    ],
    technical: [
      "`generateDocumentNumber(type, companyId?, tx?)` in `src/lib/document-numbering.ts` increments a per-company, per-year `DocumentSequence` row. Pass the transaction client so the number and the document commit together. 28 document types.",
    ],
    files: ["src/lib/document-numbering.ts"],
  },
  {
    id: "files",
    title: "Uploaded files",
    plain: [
      "Certificates, inspection photos, lab reports and tender documents are stored inside the database itself. An earlier version saved them to the server's disk, which on this hosting is wiped, so uploads were silently lost. That was fixed by moving them into the database.",
    ],
    technical: [
      "`src/lib/storage/files.ts` writes `StoredFile` rows. `signatures.ts` checks file type by leading bytes, `policy.ts` caps size and downsizes images when it saves space. Served back through `/api/files/[id]` with the session check.",
    ],
    files: ["src/lib/storage/files.ts", "src/lib/storage/policy.ts", "src/lib/storage/signatures.ts"],
  },
  {
    id: "pdfs",
    title: "PDFs, printing and email",
    module: "pdfs",
    plain: [
      "Printed documents follow the formats the business already used on paper, such as the client's standard quotation layout. They are generated on request, so a reprint always matches what is stored.",
    ],
    technical: [
      "PDF routes call `renderToBuffer` from `@react-pdf/renderer` on components in `src/lib/pdf/*-pdf.tsx`. Email routes attach the same buffer and send through `src/lib/mailer.ts`. The heavy routes get 60 s and 1 GB in `vercel.json`.",
    ],
    files: ["src/lib/pdf", "src/lib/mailer.ts", "vercel.json"],
  },
  {
    id: "sandbox",
    title: "The sandbox (practice) login",
    module: "sandbox",
    plain: [
      "A demo login can do anything an administrator can, but only on a copy of the data. The copy is refreshed every night, or on demand with the Reset button.",
    ],
    technical: [
      "The sandbox user's JWT carries `isSandbox`. Middleware sets `x-erp-sandbox`; the Prisma router sends those requests to a client whose adapter rewrites every table name to `sbx_<name>` and refuses SQL that still names a real table. `checkAccess` returns 500 for a sandbox session on an unmarked request, as a backstop.",
    ],
    files: ["src/lib/sandbox/README.md", "src/lib/sandbox/router.ts", "src/lib/sandbox/rewrite.ts"],
  },
];

/** Prisma models grouped for the data model explorer. Unlisted models fall into "Other". */
export const modelGroups: { title: string; module?: string; models: string[] }[] = [
  { title: "Company, people and access", module: "auth", models: ["CompanyMaster", "User", "EmployeeMaster", "DepartmentMaster", "EmailOtp", "AuditLog", "Alert", "DocumentSequence", "FinancialYear", "StoredFile"] },
  { title: "Customers, vendors and terms", module: "masters", models: ["CustomerMaster", "CustomerTermDefault", "CustomerDispatchAddress", "CustomerContact", "BuyerMaster", "VendorMaster", "Tag", "CustomerTag", "IndustrySegmentMaster", "PaymentTermsMaster", "DeliveryTermsMaster", "OfferTermTemplate", "TransporterMaster"] },
  { title: "Product catalogue", module: "masters", models: ["ProductSpecMaster", "AdditionalSpecOption", "SizeMaster", "LengthMaster", "FittingMaster", "FlangeMaster", "MaterialCodeMaster", "ClientItemMaster", "TaxMaster", "CurrencyMaster", "UomMaster", "DimensionalStandardMaster", "TestingMaster", "InspectionAgencyMaster", "QualityRequirement", "CertificationTypeMaster"] },
  { title: "Quotations and tenders", module: "quotations", models: ["Quotation", "QuotationItem", "QuotationTerm", "QuotationEmailLog", "TechnicalExchangeDetail", "RateRevision", "Tender", "TenderItem", "TenderTerm", "TenderDocument"] },
  { title: "Customer orders", module: "orders", models: ["ClientPurchaseOrder", "ClientPOItem", "ClientPOTerm", "POAcceptance", "POAcceptanceEmailLog", "SalesOrder", "SalesOrderItem", "OrderProcessingItem", "StockReservation"] },
  { title: "Purchase", module: "purchase", models: ["PurchaseRequisition", "PRItem", "RFQ", "RFQVendor", "VendorQuotation", "VendorQuotationItem", "SupplierQuotation", "SupplierQuotationItem", "SupplierQuotationCharge", "SupplierQuotationDocument", "ComparativeStatement", "CSEntry", "PurchaseOrder", "POItem"] },
  { title: "Stock and warehouse", module: "inventory", models: ["GoodsReceiptNote", "GRNItem", "InventoryStock", "PipeMaterialDetail", "WarehouseMaster", "WarehouseAddress", "WarehouseLocation", "WarehouseIntimation", "WarehouseIntimationItem", "WarehouseItemDetail", "StockIssue", "StockIssueItem"] },
  { title: "Quality and inspection", module: "quality", models: ["Inspection", "InspectionParameter", "InspectionOffer", "InspectionOfferItem", "InspectionOfferItemHeat", "InspectionPrep", "InspectionPrepItem", "HeatEntry", "HeatMTCDocument", "QCRelease", "NCR", "LabLetter", "LabReport"] },
  { title: "Test certificates (MTC)", module: "mtc", models: ["MTCMaterialSpec", "MTCChemicalElement", "MTCMechanicalProperty", "MTCImpactProperty", "MTCNoteMaster", "MTCCertificate", "MTCCertificateItem", "MTCChemicalResult", "MTCMechanicalResult", "MTCImpactResult", "MTCDocument"] },
  { title: "Dispatch and money", module: "dispatch-finance", models: ["PackingList", "PackingListItem", "DispatchNote", "Invoice", "InvoiceItem", "InvoiceEmailLog", "PaymentReceipt"] },
];
