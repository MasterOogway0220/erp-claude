import type { MilestoneDef } from "../history";

/**
 * Hand-written milestones for /document/history, oldest first.
 *
 * Each milestone claims every commit after the previous milestone's
 * lastCommit, up to and including its own (in `git log --reverse
 * --no-merges --date-order` order). See docs/code/src/lib/document/data/milestones.ts.md.
 */
export const milestones: MilestoneDef[] = [
  {
    id: "first-build",
    title: "The first build",
    lastCommit: "d56d787f38",
    summary: [
      "The project started on 11 February 2026 as an empty web app and, within two days, had the skeleton of a full trading ERP: login, a dashboard, masters for customers, vendors and products, quotations, sales orders, purchase requisitions and purchase orders, stock, inspections, NCRs, GRNs, dispatch, payments, an audit log and a global search.",
      "Much of this first version was broad rather than deep. It was built against a written plan in phases, so most screens existed but had not yet been used by the business. A first hosting setup on Render was tried and a production seed script was added so a fresh database starts with an admin user and document number series.",
    ],
    highlights: [
      "Core ERP shell: login, sidebar, dashboard",
      "Sales orders, purchase requisitions and purchase orders with amendments",
      "Stock, inspections, NCR, GRN, dispatch and payment screens",
      "Quotation module with PDF output",
      "Audit log and global search",
      "Testing Master for lab test types",
    ],
  },
  {
    id: "masters-revisions-roles",
    title: "Masters, quotation revisions and roles",
    lastCommit: "ee2678120f",
    summary: [
      "The second week deepened the parts the business would touch first. New masters arrived for buyers, employees, units, material codes, financial years and the company itself, and quotations gained standard and non-standard formats with PDF and email.",
      "A quotation revision system was added: a revised quotation keeps the same number with a new revision, the two versions can be compared side by side, and lost deals record a reason. Role-based permissions were wired into every API route, and credit and debit notes were added to finance.",
      "A review pass fixed real defects, including stock being reduced twice (once on reservation and again on dispatch) and quotations failing to save because database columns had never been created in production.",
    ],
    highlights: [
      "Standard and non-standard quotations with PDF and email",
      "Quotation revisions with side-by-side comparison and loss reasons",
      "Role-based access checks on all API routes",
      "Credit and debit notes",
      "Fixed stock being decremented twice on dispatch",
      "Loading skeletons and better data tables",
    ],
  },
  {
    id: "hosting-and-sop-gaps",
    title: "Moving to Vercel and Hostinger, closing SOP gaps",
    lastCommit: "34af56cc32",
    summary: [
      "Hosting settled into the shape it still has: the application on Vercel and the database on Hostinger's shared MySQL (MariaDB). That move needed a new database driver for Prisma 7, a switch from PostgreSQL to MySQL, and the removal of build steps that tried to reach a database Hostinger's firewall would not let Vercel touch during builds. A script holding exposed credentials was removed at the same time.",
      "Against the client's standard operating procedures, a batch of gaps was closed: warehouse location tags and an authorised stock issue workflow with an issue slip, purchase order PDFs and vendor approval, GST invoices and packing lists as PDFs with email and e-invoice JSON, charts on the management dashboards, and NCR corrective action tracking.",
      "Because the hosting could not run a headless browser for PDFs, document downloads switched to print-ready pages the browser prints itself. Quotation terms were loaded from the client's Excel master.",
    ],
    highlights: [
      "App on Vercel, database on Hostinger MariaDB",
      "Stock issue authorisation and issue slip",
      "Invoice and packing list PDFs, invoice email, e-invoice JSON",
      "Purchase order PDF and vendor approval",
      "NCR corrective actions and heat number search on dispatch",
      "Domestic and export offer terms seeded from Excel",
    ],
  },
  {
    id: "masters-overhaul",
    title: "Masters overhaul and quotation layout",
    lastCommit: "7b20057952",
    summary: [
      "Early March rebuilt the reference data screens. Every master moved from pop-up dialogs to its own create and edit pages, company and customer forms learned to fill city and state from a PIN code and company details from a GSTIN, warehouses gained multiple addresses and rack locations, and fitting and flange masters were added.",
      "The top role was renamed from ADMIN to SUPER_ADMIN, and module access settings were added to employees. Many small layout passes tightened the quotation form so the header and item rows fit on screen, and a round of audit fixes repaired broken fields across vendors, sales orders, invoices and packing lists.",
    ],
    highlights: [
      "Dedicated create and edit pages for every master",
      "PIN code and GSTIN auto-fill",
      "Fitting and flange masters, weight calculation",
      "SUPER_ADMIN role and per-employee module access",
      "Quotation header and item layout reworked",
      "Post-approval editing and inline terms management",
    ],
  },
  {
    id: "multi-company-purchase-mtc",
    title: "Multiple companies, purchase and MTC",
    lastCommit: "a780840c38",
    summary: [
      "Mid March made the system multi-company. Data became scoped by company, a company ADMIN role was added below the super admin, a separate super admin portal let the operator create companies and their admins, and master data was isolated per company.",
      "Two large modules landed. Purchase gained RFQs sent to several vendors, vendor quotation entry and a comparative statement that ranks vendors L1, L2, L3, plus a procurement dashboard. Quality gained a full Mill Test Certificate (MTC) module with a material specification master, chemical and mechanical results, and a certificate PDF in the standard EN 10204 3.1 layout.",
      "Alerts for due inspections and deadlines appeared, quotations learned to look up past quotes for the same customer and material, and PDF generation went through several attempts to run on Vercel before quotation emails switched to an inline HTML body.",
    ],
    highlights: [
      "Company-scoped data and company ADMIN role",
      "Super admin portal to create companies and admins",
      "RFQ, vendor quotations and comparative statement",
      "MTC module with certificate PDF",
      "Alerts and notifications",
      "Past quote lookup on quotations",
    ],
  },
  {
    id: "order-processing-and-tenders",
    title: "Order processing, PO acceptance and tenders",
    lastCommit: "6970d2aee8",
    summary: [
      "One very large day, 11 April, built the order side end to end from written designs. Client purchase orders gained delivery dates and rate negotiation with a history of rate revisions. The PO acceptance letter became a real PDF that can be emailed to the client, with an email log.",
      "Order processing arrived: an order is created from the client PO, each line is configured for testing, inspection and coating, stock is allotted from inventory or routed to purchase, and the warehouse records per-pipe details before an inspection offer is generated.",
      "A tender register with documents and EMD tracking, and a supplier quotation register, were also added.",
    ],
    highlights: [
      "Sales dashboard and client PO rate revisions",
      "PO acceptance letter PDF and email",
      "Order processing wizard from client PO",
      "Stock allotment with automatic material and purchase requisitions",
      "Warehouse per-pipe details and inspection offer generation",
      "Tender register and supplier quotations",
    ],
  },
  {
    id: "tender-links-inspection-prep",
    title: "Tender links and inspection preparation",
    lastCommit: "5e7cff0049",
    summary: [
      "Tenders were linked to the quotations and orders raised from them, and a draft purchase order could now be fully edited.",
      "Inspection preparation was built: heats are recorded against an order's items with their MTC documents, and an inspection offer is generated by choosing items, heats and pieces. Offers gained an approval workflow, and only quality staff could manage MTC documents. Reports and Admin were taken out of the sidebar for the time being.",
    ],
    highlights: [
      "Quotation and order creation from a tender",
      "Edit draft purchase orders",
      "Inspection prep with heat entries and MTC documents",
      "Inspection offer generation by item, heat and piece",
      "Offer approval workflow",
    ],
  },
  {
    id: "go-live-preparation",
    title: "Preparing for real use",
    lastCommit: "84331205ec",
    summary: [
      "With the client starting to use the system, April focused on what they would see. Customer contacts became Buyer Contacts tied to a department master, quotation type and currency were set automatically from whether a customer is domestic or international, and the material code list was narrowed to the customer's own history.",
      "Quotation numbers moved to the client's real format, NPS/26/15XXX, continuing from 15041. Modules the client was not yet ready for were hidden in production behind a flag, leaving Dashboard, Masters and Quotations, and test data was cleared out.",
    ],
    highlights: [
      "Buyer Contact master with departments",
      "Quotation number format NPS/26/15XXX",
      "Domestic or export terms chosen from customer type",
      "Active and inactive switches on masters",
      "Unfinished modules hidden in production",
    ],
  },
  {
    id: "stability-and-pdf-engine",
    title: "Speed, deletion rules and a new PDF engine",
    lastCommit: "4e810bb708",
    summary: [
      "A connection bottleneck to the database was fixed and composite indexes added. Soft delete (hiding instead of removing records) was introduced across many tables and then rolled back the next day, because newly saved master records stopped appearing.",
      "Quotation PDFs moved from a headless browser to a PDF library that runs inside the server, so downloads work on Vercel. Currency conversion started using live exchange rates. A separate test user and test company were seeded so testing never touched real data, and the screens were simplified by removing breadcrumbs, section labels and coloured icons.",
    ],
    highlights: [
      "Database connection bottleneck fixed, indexes added",
      "Soft delete tried and reverted",
      "Quotation PDFs rendered in-process with react-pdf",
      "Live exchange rates for currency conversion",
      "Isolated test user and test company",
      "Product Requirements Document added",
    ],
  },
  {
    id: "sales-prd",
    title: "The sales flow rebuilt from the PRD",
    lastCommit: "b00d0e7325",
    summary: [
      "After meetings with the client in April, a Sales PRD was written and built in five planned steps in late May. Automated tests were introduced for the first time, starting with an exchange-rate library.",
      "Client PO registration gained international customers with USD and INR totals, a frozen exchange rate, committed delivery dates and the client's own line references. PO acceptance became a three-step wizard that produces its PDF on finalise. Lab letters could be generated from order processing, alerts fired on failed inspections, and the dispatch dossier refused to go out with missing documents.",
      "The Sales module was renamed Order Processing, became a single guided wizard per order (review, allotment, processing), and gained the quality assurance plan (QAP) at order level. A bug where a client PO did not move to Accepted on every acceptance path was fixed.",
    ],
    highlights: [
      "Test harness (vitest) and exchange-rate library",
      "Client PO in USD or INR with GST rules",
      "Three-step PO acceptance wizard with auto PDF",
      "Order Processing wizard replaces the Sales module",
      "Order-level QAP feeding warehouse and inspection",
      "Client Status Report",
    ],
  },
  {
    id: "access-sessions-quotation-format",
    title: "Open access, safer sessions, client quotation format",
    lastCommit: "b9e3e9115b",
    summary: [
      "By owner decision, role and module restrictions stopped being enforced: every signed-in user can reach every module. The audit log was put back in the sidebar and logins started being recorded.",
      "Users were being logged out while saving large quotations. The cause was a single failed database check during the session refresh, which next-auth treated as no session. Sessions now survive brief database errors. Quotation prices became optional while drafting and compulsory before approval, with a DRAFT watermark on unapproved PDFs.",
      "Quotation PDFs became true A4 with pagination, and the standard quotation was reworked to match the client's own QTN-Rev.2 paper format. Scrolling over a number field no longer changes its value, which had been silently altering rates.",
    ],
    highlights: [
      "All modules open to every signed-in role",
      "Audit log in the sidebar, logins recorded",
      "Sessions survive transient database errors",
      "Prices optional in draft, enforced at approval",
      "A4 paginated PDFs in the client's QTN-Rev.2 format",
      "Tenders share the quotation number series",
    ],
  },
  {
    id: "new-product-catalogue",
    title: "The new product catalogue",
    lastCommit: "49d0085125",
    summary: [
      "The product masters were replaced from the client's new Excel master files: 263 pipe rows, 2,186 fitting rows and 396 flange product and material pairs. These sheets are laid out as column pools, not one row per product, so a dedicated importer was written for them.",
      "Catalogue masters (products, sizes, lengths, specifications) were made shared across all companies, because the physical steel catalogue does not differ per company. A large cross-check found and fixed 40 linking problems between products, materials and sizes in quotations and purchase orders. A new ASME B16.5 flange master and a Plates category followed.",
    ],
    highlights: [
      "Product masters reloaded from the client's new files",
      "Pool-based fitting and flange sizes",
      "Catalogue shared across companies",
      "40 linking audit findings fixed",
      "ASME B16.5 flange master and Plates category",
      "Prepared By bound to the logged-in user",
    ],
  },
  {
    id: "uploads-inventory-purchase-follow-up",
    title: "Uploads that stick, inventory live, vendor follow-up",
    lastCommit: "b3d04c5bed",
    summary: [
      "A serious defect was found: every uploaded document had been lost, because files were written to temporary or read-only folders on Vercel. Uploads now live in the database, which repaired MTCs, inspection images, lab reports, QAP documents and the dispatch dossier.",
      "Email based two-step login was built, then kept switched off in the interface, with admin accounts exempt so they can always get in. The Inventory module went live as one sidebar entry. Client POs gained a dispatch address, purchase orders gained vendor milestones (acknowledged, in production, ready for dispatch), the signed acceptance copy could be stored, and a daily job reminds vendors about open RFQs and marks non-responders.",
    ],
    highlights: [
      "Uploaded files stored in the database",
      "Email one-time-code login built, kept dormant",
      "Inventory module live",
      "Dispatch address chosen on the client PO",
      "Vendor PO milestones and RFQ reminders",
    ],
  },
  {
    id: "handover-docs-and-database-stability",
    title: "Handover documentation and database stability",
    lastCommit: "c62e692337",
    summary: [
      "Every code file received a companion explainer under docs/code, written for a developer who does not know the piping trade, so the system can be handed over.",
      "Quotation editing was made safe: opening and saving a quotation without changes no longer alters anything, after reports of lengths, currencies and dates shifting. A dropdown library quirk that silently blanked fields was neutralised.",
      "Most of the rest was fighting the shared database host. Connection pool settings were tuned, a health check learned to say why the database was unreachable, and when Hostinger blocked the Mumbai server addresses the app moved to Singapore. A database outage is now reported as such instead of as a wrong password, which had led to needless password resets. Lines can be quoted at zero or marked Regret.",
    ],
    highlights: [
      "Explainer document for every code file",
      "Open and save a quotation changes nothing",
      "Connection pool and health check fixes",
      "Database outage no longer shown as invalid password",
      "Unit dropdown reads the Unit Master",
      "Zero rates and per-line Regret",
    ],
  },
  {
    id: "performance-and-caching",
    title: "Performance and caching",
    lastCommit: "2ba737efe4",
    summary: [
      "Users kept seeing \"cannot log in\" and \"cannot save\", both caused by too many database connections against the shared host's limits. A Render deployment was prepared as an alternative host, and the app itself was made to do far less work per request.",
      "The headless browser was removed from the bundle entirely: all PDF routes now render in-process. Screens moved onto a shared data cache, master lists were cached on the server, and list endpoints stopped sending whole records nobody displays. Order processing gaps were closed, most importantly carrying the client's technical requirements through to purchase so vendors are not ordered material that fails inspection.",
      "Six dashboard pages that answered signed-out visitors were closed, sessions were bounded at 30 idle days, the database connection pool stopped burning through the host's hourly connection cap, and every module was shown in production.",
    ],
    highlights: [
      "Chromium removed, all PDFs via react-pdf",
      "Browser and server caching for screens and masters",
      "Smaller list payloads",
      "Client technical requirements reach purchase",
      "Six unprotected pages closed",
      "Every module visible in production",
    ],
  },
  {
    id: "quotation-details-and-sandbox",
    title: "Quotation details and the sandbox login",
    lastCommit: "36be33867f",
    summary: [
      "Quotations gained a real Remarks line, customer item IDs with their own master for non-standard quotations, and item remarks on non-standard PDFs. The deal owner, not whoever is logged in, now signs the PDF and the email.",
      "A sandbox login was introduced: an admin account whose every write goes to separate copies of the tables, so changes can be tried on real screens without touching real data. The fixes from the 3 and 6 October meetings were first shown only to that login, tested live, then switched on for everyone on 8 October.",
    ],
    highlights: [
      "Quotation Remarks and customer item IDs",
      "Deal owner shown as the contact on PDFs and email",
      "Sandbox login writing to separate table copies",
      "Meeting fixes previewed on sandbox, then released",
      "Tender terms and conditions",
    ],
  },
  {
    id: "security-and-stock-entry",
    title: "Security hardening and stock entry",
    lastCommit: "8687801aba",
    summary: [
      "Stock could now be added by hand or imported from the client's inventory spreadsheet, not only through a goods receipt.",
      "A security review closed many findings: records are checked against the caller's company, uploads are restricted by real file type, concurrent goods receipts and stock issues are locked so the same stock cannot be dispatched twice, and a settings file that had exposed database credentials in the repository was removed (the credentials still need rotating). Dependencies were upgraded to clear known advisories.",
      "Tabs left open on an old deployment now reload themselves, an 8.7 MB city list was dropped from two pages, and long transaction lists are capped at the newest 500 rows.",
    ],
    highlights: [
      "Add stock by hand and import the stock sheet",
      "Company checks on record lookups",
      "File type checks on uploads",
      "Row locking on receipts and stock issues",
      "Exposed credentials file removed from the repo",
      "Stale tabs reload, lighter pages",
    ],
  },
  {
    id: "saas-platform-console",
    title: "Toward SaaS: the platform console",
    lastCommit: "b73fd08ebb",
    summary: [
      "The stock view gained MTC columns, and past-quote matching on quotations became strict: only quotations actually given to the client, for the same product, material, specification and size, count. The TPI agency master was made reachable and the dummy agencies removed.",
      "The ERP began its move to a product sold to many companies. A super admin console now lets the operator see every company's usage, onboard a new company with its first admin in one step, view a company's activity, and open its dashboard to support it, with that access recorded in the company's audit log.",
      "The same day, companies gained plans: a status (trial, active or suspended), a trial end date, a user limit and the set of modules they may use, plus their own brand colour and logo. Suspended companies and ended trials are refused at login. The company filter was made fail safe, so a login with no company now sees nothing instead of everything. The database change for plans was written but not yet applied to the live database.",
    ],
    highlights: [
      "MTC columns on the stock view",
      "Stricter past-quote matching",
      "TPI agency master reachable and editable",
      "Super admin console: overview, companies, onboarding",
      "Company access recorded in the audit log",
      "Company plans: trial, active, suspended, user limit, modules",
      "Company brand colour and logo in the workspace",
      "Company filter fails closed when there is no company",
    ],
  },
];
