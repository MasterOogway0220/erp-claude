import type { GlossaryEntry } from "./types";

/**
 * Plain-language definitions for the trade, tax and software terms used across
 * the /document site. Prose elsewhere refers to these with {{id}} markers.
 */
export const glossary: GlossaryEntry[] = [
  // Piping
  {
    id: "NB",
    term: "NB (Nominal Bore)",
    short: "The trade name for a pipe's size, such as 6\" NB. It is a label, not an exact measurement of the inside or outside of the pipe.",
    long: "Pipes are identified by nominal bore and schedule together, written like `6\"NB X SCH 40`. The actual outside diameter for each nominal bore is fixed by the dimensional standard, so two pipes of the same NB always fit the same fittings.",
    category: "Piping",
  },
  {
    id: "SCH",
    term: "SCH (Schedule)",
    short: "A class that fixes how thick a pipe's wall is for a given size, such as SCH 40 or SCH 80. A higher schedule means a thicker wall.",
    long: "Together with NB, the schedule identifies a pipe completely: `6\"NB X SCH 40`. Quotations and the product catalogue are built around these two values.",
    category: "Piping",
  },
  {
    id: "OD",
    term: "OD (Outside Diameter)",
    short: "The measured outside width of a pipe, in millimetres or inches. Fixed by the standard for each nominal bore.",
    category: "Piping",
  },
  {
    id: "WT",
    term: "WT (Wall Thickness)",
    short: "How thick the pipe wall is, in millimetres. Follows from the schedule and size, and drives the pipe's weight per metre.",
    long: "The ERP uses OD and WT to calculate weight, which matters because steel is often priced and shipped by weight.",
    category: "Piping",
  },
  {
    id: "seamless",
    term: "Seamless pipe (SMLS)",
    short: "Pipe made by piercing a solid steel bar, so it has no welded joint along its length. Preferred for high pressure and high temperature service.",
    category: "Piping",
  },
  {
    id: "ERW",
    term: "ERW (Electric Resistance Welded) pipe",
    short: "Pipe rolled from steel strip and welded along its length. Cheaper than seamless and widely used for lower pressure work.",
    long: "Larger welded pipe may be LSAW (longitudinally submerged arc welded). In the product catalogue, construction is recorded as seamless, welded or forged.",
    category: "Piping",
  },
  {
    id: "PSL",
    term: "PSL (Product Specification Level)",
    short: "A quality level in the API 5L line pipe standard. PSL 1 is the basic level; PSL 2 adds tighter chemistry limits, mandatory toughness testing and more inspection.",
    long: "A customer asking for API 5L PSL 2 pipe is asking for a stricter, more expensive product than PSL 1 of the same grade, so the level must appear on the quotation and the test certificate.",
    category: "Piping",
  },
  {
    id: "ASTM",
    term: "ASTM / ASME / API standards",
    short: "Published standards that define a steel product: ASTM covers material grades (for example ASTM A106 Grade B), ASME B36 and B16 cover dimensions, API 5L covers line pipe.",
    long: "A product line in this ERP is described by its material standard and grade plus its dimensional standard, for example ASME B36.10 for carbon steel pipe or B16.5 for flanges up to 24 inches.",
    category: "Piping",
  },
  {
    id: "flange",
    term: "Flange",
    short: "A ring with bolt holes welded or screwed onto a pipe end so two pipes can be bolted together and taken apart later.",
    long: "Flanges are sized by NB and pressure rating, with a sealing face such as RF (raised face) or RTJ (ring type joint). Above 24 inches there are two incompatible standards, B16.47 Series A and Series B, which share size labels, so the series must always be stated.",
    category: "Piping",
  },
  {
    id: "fitting",
    term: "Fitting",
    short: "Any piece that joins or redirects pipe: elbows, tees, reducers, caps. Butt-weld fittings follow ASME B16.9; socket-weld and threaded ones follow B16.11.",
    long: "Reducing fittings have two sizes, quoted large end first, for example `6\"NB X SCH 40 - 4\"NB X SCH 40`.",
    category: "Piping",
  },
  {
    id: "heat",
    term: "Heat number",
    short: "The identifier of one batch of molten steel at the mill. It is stamped on every pipe from that batch and links the pipe to its test certificate.",
    long: "Heat numbers are what make traceability work: from a pipe on a customer's site you can find its MTC, the purchase order it arrived on and every inspection it passed. The ERP records heats on goods receipts, stock lines and certificates.",
    category: "Piping",
  },

  // Trade documents
  {
    id: "enquiry",
    term: "Enquiry (inquiry)",
    short: "A customer's request for prices on a list of items. It is the starting point of every sale and usually carries the customer's own reference number.",
    category: "Trade documents",
  },
  {
    id: "revision",
    term: "Revision (Rev.)",
    short: "A changed version of a document already sent, such as a quotation revised after the customer negotiates. Each revision keeps the same number with Rev.1, Rev.2 and so on, and supersedes the previous one.",
    category: "Trade documents",
  },
  {
    id: "tender",
    term: "Tender",
    short: "A formal invitation from a large buyer (often a government body or big project) for suppliers to submit sealed offers by a closing date. Usually comes with strict terms and documents.",
    long: "In this ERP tenders are tracked separately but take their numbers from the same series as quotations.",
    category: "Trade documents",
  },
  {
    id: "PO",
    term: "PO (Purchase Order)",
    short: "A buyer's formal order to a supplier. A client PO is the order a customer sends us; our own PO is the order we send a vendor.",
    category: "Trade documents",
  },
  {
    id: "SO",
    term: "SO (Sales Order)",
    short: "Our internal record of a confirmed customer order, created from the client's PO. Stock reservation, dispatch and invoicing all hang off it.",
    category: "Trade documents",
  },
  {
    id: "PR",
    term: "PR (Purchase Requisition)",
    short: "An internal request to buy material, raised when stock is short for an order or needed for stock. It is approved before anyone asks vendors for prices.",
    category: "Trade documents",
  },
  {
    id: "RFQ",
    term: "RFQ (Request for Quotation)",
    short: "Our request to several vendors asking them to quote prices and terms for the items on a requisition.",
    category: "Trade documents",
  },
  {
    id: "CS",
    term: "CS (Comparative Statement)",
    short: "A side-by-side table of the vendor quotes received for an RFQ, ranking them by total landed cost so the best offer is clear.",
    category: "Trade documents",
  },
  {
    id: "L1",
    term: "L1 / L2 / L3",
    short: "Ranking of vendor offers on a comparative statement: L1 is the lowest total landed cost, L2 the next, and so on.",
    long: "Choosing any vendor other than L1 requires a written justification in the ERP, so purchase decisions can be audited.",
    category: "Trade documents",
  },
  {
    id: "GRN",
    term: "GRN (Goods Receipt Note)",
    short: "The record made when material arrives at our warehouse from a vendor: what came, how much, which heat numbers. It puts the material into stock as under inspection.",
    category: "Trade documents",
  },
  {
    id: "packing-list",
    term: "Packing list",
    short: "A list of exactly what is in a shipment: each item, quantity, heat number, bundle and weight. Travels with the goods.",
    category: "Trade documents",
  },
  {
    id: "invoice",
    term: "Invoice (tax invoice)",
    short: "The bill sent to the customer for goods dispatched, showing price, tax and total. Under GST, tax invoices must be numbered in one unbroken series per financial year.",
    category: "Trade documents",
  },
  {
    id: "incoterms",
    term: "Incoterms and delivery terms",
    short: "Standard trade terms that say who pays for transport and insurance and where responsibility passes from seller to buyer, for example Ex-Works or FOR destination.",
    category: "Trade documents",
  },
  {
    id: "LD",
    term: "LD (Liquidated Damages) clause",
    short: "A contract term that sets a penalty for late delivery, typically a percentage of the order value per week of delay, for example 0.5% per week.",
    category: "Trade documents",
  },

  // Quality
  {
    id: "MTC",
    term: "MTC (Mill Test Certificate)",
    short: "The certificate from the steel mill proving a heat's chemical composition and mechanical properties meet the standard. The single most important document that travels with the steel.",
    long: "Under EN 10204, a type 3.1 certificate is issued by the manufacturer's own inspection department; a type 3.2 is also verified and signed by an independent inspector, usually the TPI the customer names. The ERP stores mill MTCs and also issues its own MTC certificates.",
    category: "Quality",
  },
  {
    id: "TPI",
    term: "TPI (Third Party Inspection)",
    short: "An independent inspection agency, usually named by the customer, that checks the material and witnesses tests before it is dispatched.",
    category: "Quality",
  },
  {
    id: "QC",
    term: "QC (Quality Control)",
    short: "Checking that received or outgoing material matches what was ordered and passes the required tests. Material is released for sale only after QC accepts it.",
    category: "Quality",
  },
  {
    id: "NDT",
    term: "NDT (Non-Destructive Testing)",
    short: "Tests that check material for hidden flaws without damaging it, such as ultrasonic, radiography or hydro testing.",
    category: "Quality",
  },
  {
    id: "NCR",
    term: "NCR (Non-Conformance Report)",
    short: "A formal record that some material does not meet requirements, what went wrong and what will be done about it: return to vendor, rework, scrap, or use as is.",
    category: "Quality",
  },

  // Accounting and tax
  {
    id: "GST",
    term: "GST (Goods and Services Tax)",
    short: "India's tax on sales. Within one state it is split into CGST and SGST; between states it is charged as IGST. Each business has a GSTIN registration number.",
    category: "Accounting and tax",
  },
  {
    id: "HSN",
    term: "HSN code",
    short: "The government classification code for a product, printed on invoices. It decides the GST rate that applies.",
    category: "Accounting and tax",
  },
  {
    id: "FY",
    term: "FY (Financial Year)",
    short: "The Indian accounting year, 1 April to 31 March, written like 2026-27. Document numbers restart at the start of each financial year.",
    category: "Accounting and tax",
  },
  {
    id: "credit-note",
    term: "Credit note",
    short: "A document that reduces what a customer owes, for example after goods are returned or a price is corrected. In this ERP it is a type of invoice raised against the customer.",
    category: "Accounting and tax",
  },
  {
    id: "debit-note",
    term: "Debit note",
    short: "A document that increases what a customer owes, for example to correct an under-charged price or add a missed charge. In this ERP it is a type of invoice raised against the customer.",
    category: "Accounting and tax",
  },

  // Software
  {
    id: "ERP",
    term: "ERP (Enterprise Resource Planning)",
    short: "One system that runs a company's whole operation, from quotation to purchase, stock, quality, dispatch and payment, so every department works from the same records.",
    category: "Software",
  },
  {
    id: "SaaS",
    term: "SaaS (Software as a Service)",
    short: "Software that one provider hosts and many customer companies use over the internet, paying for access instead of installing it themselves.",
    category: "Software",
  },
  {
    id: "tenant",
    term: "Tenant",
    short: "One customer company using the shared system. Each tenant's data is kept separate, so they only ever see their own records.",
    category: "Software",
  },
  {
    id: "super-admin",
    term: "Super admin",
    short: "The platform operator who runs the ERP for all customer companies: onboards them, watches usage and can enter any company's workspace to help. Not a customer role.",
    category: "Software",
  },
  {
    id: "sandbox",
    term: "Sandbox",
    short: "A safe practice copy of the system. The sandbox login can do anything on a copy of the data without affecting the real records.",
    category: "Software",
  },
  {
    id: "OTP",
    term: "OTP (One-Time Password)",
    short: "A short code, here six digits, sent by email and valid once for a few minutes, typed in after the password to prove it is really you.",
    category: "Software",
  },
  {
    id: "2FA",
    term: "2FA (Two-factor authentication)",
    short: "Signing in with two proofs: something you know (the password) and something you have (access to your email for the code). Switchable on or off for the whole system.",
    category: "Software",
  },
  {
    id: "audit-log",
    term: "Audit log",
    short: "A permanent record of who did what and when: who created, changed, approved or deleted a document, and who logged in.",
    category: "Software",
  },
  {
    id: "API",
    term: "API",
    short: "The set of addresses the screens use to ask the server for data or to save it. The browser never talks to the database directly; it always goes through the API.",
    category: "Software",
  },
  {
    id: "database",
    term: "Database",
    short: "Where all the records are stored permanently. This ERP uses a MariaDB (MySQL-compatible) database hosted on Hostinger.",
    category: "Software",
  },
  {
    id: "server",
    term: "Server",
    short: "The computer program that receives requests from the screens, checks who is asking, reads or writes the database and sends back the answer. This ERP's server runs on Vercel.",
    category: "Software",
  },
  {
    id: "PDF",
    term: "PDF",
    short: "A fixed-layout document file that looks the same on every screen and printer. The ERP produces quotations, invoices, certificates and other papers as PDFs.",
    category: "Software",
  },
  {
    id: "cron",
    term: "Cron job",
    short: "A task the system runs by itself on a timetable, such as the nightly sandbox refresh or daily RFQ reminder emails to vendors.",
    category: "Software",
  },
];
