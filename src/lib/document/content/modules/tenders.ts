import type { ModuleDoc } from "../types";

export const doc: ModuleDoc = {
  slug: "tenders",
  title: "Tenders",
  group: "Selling",
  summary:
    "Formal bid invitations from large buyers, tracked from the day they are spotted to won or lost, and turned into a quotation or order when needed.",
  purpose: [
    "Big buyers such as refineries and public sector companies often do not send a simple enquiry. They publish a {{tender}}: a formal invitation to bid, with a closing date, an opening date, a bill of quantities (the list of items and quantities to price) and sometimes a deposit called EMD that bidders must lodge to be allowed to bid.",
    "The Tenders module records each such opportunity, its dates, the deposit, its documents and the item list, and follows it through the bid process. A tender is treated as one of three kinds of quotation (standard, non-standard and tender) and shares the quotation number series, so it appears in the Quotations list.",
    "When the client places an order against a tender, the system builds an ordinary quotation from it behind the scenes, so the rest of the order process works exactly as it does for any other quotation.",
  ],
  whoUsesIt:
    "Sales and tendering staff who watch tender portals and prepare bids. Management follows which tenders were bid, won or lost.",
  screens: [
    { name: "Tenders list", path: "/tenders", what: "All tender records with status and key dates. Reached from Quotations, and tender rows also appear in the Quotations list." },
    { name: "New tender", path: "/tenders/create", what: "Opened from the Tender Quotation card on the New quotation screen. Captures the source, the client's own tender number, organisation, project, location, dates, EMD, the item list and terms. Also the edit screen with `?editId=`." },
    { name: "Tender detail", path: "/tenders/[id]", what: "Status, documents, and buttons to create a standard or non-standard quotation, or an order, from the tender. Lists quotations and orders already raised from it." },
  ],
  flow: [
    {
      title: "Register the tender",
      plain: "When a tender is spotted, staff record where it came from, the client's tender number, the organisation, project and location, the closing and opening dates, the estimated value and whether an EMD deposit is needed.",
      technical: "`POST /api/tenders` creates `Tender` with status `IDENTIFIED`. Its number comes from the quotation series (`QUOTATION_SERIES` in `src/lib/document-numbering.ts`).",
    },
    {
      title: "Enter the bill of quantities",
      plain: "The list of items the client wants priced is entered line by line: product, material, additional spec, size, quantity, unit and an estimated rate.",
      technical: "`tenderItemRows` in `src/lib/tenders/items.ts` maps submitted lines to `TenderItem` rows; on edit the list is replaced wholesale.",
    },
    {
      title: "Attach the tender documents",
      plain: "The tender papers downloaded from the portal can be uploaded and kept with the record.",
      technical: "`TenderDocument` rows; files are stored in the database. The route previously wrote to a read-only filesystem on the host and failed.",
    },
    {
      title: "Move it through the bid process",
      plain: "The status moves step by step: Identified, Document purchased, Bid preparation, Submitted, Opened, then Won or Lost. At any early stage the company can decide not to bid.",
      technical: "Allowed moves are listed in `src/app/api/tenders/[id]/route.ts`: IDENTIFIED to DOCUMENT_PURCHASED or NO_BID, through to OPENED to WON or LOST. Anything else returns 400.",
    },
    {
      title: "Raise a quotation from it",
      plain: "If a priced quotation is needed, the tender detail page opens the standard or non-standard quotation form pre-filled with the tender's lines and terms.",
      technical: "`/quotations/create/standard?tenderId=` or `/nonstandard?tenderId=`. The new quotation keeps `sourceTenderId`, which survives revisions. Terms pass through `followCurrencyTerm` so a USD tender's currency row is not carried onto an INR quotation unchanged.",
    },
    {
      title: "Register the client's PO against it",
      plain: "When the client sends a PO, the tender appears in that client's quotation list on the Client PO screen. Choosing it builds an order quotation from the tender the first time, and every later PO on the same tender draws from that one quotation's balance.",
      technical: "`/api/tenders/for-client` and `/api/tenders/[id]/order-quotation`, rules in `src/lib/tenders/order-quotation.ts`.",
    },
  ],
  data: [
    { model: "Tender", plain: "The opportunity: source, client's tender reference, organisation, project, location, dates, currency, estimated value, EMD details and status." },
    { model: "TenderItem", plain: "The bill of quantities lines." },
    { model: "TenderTerm", plain: "The tender's terms, started from the Offer Terms list or the customer's defaults, including custom rows that can be renamed or removed." },
    { model: "TenderDocument", plain: "Uploaded tender papers." },
    { model: "Quotation", plain: "The order quotation built from a tender, linked back through `sourceTenderId`." },
  ],
  rules: [
    {
      plain: "A tender marked No bid or Lost can never receive a client PO. Every other status can, because in practice the status is rarely moved along.",
      technical: "`NOT_ORDERABLE_TENDER_STATUSES`. In November 2026, 27 of 31 tenders were still IDENTIFIED.",
    },
    {
      plain: "A tender counts as a given client's when its client field is that client, or, when no client is set, when the organisation name matches the client's name.",
      technical: "`tenderMatchesCustomer` ignores case, punctuation, spacing, a leading 'M/s.' and Ltd, Pvt, Co, Corp and & abbreviations, because live data holds several spellings of one client.",
    },
    {
      plain: "Tenders share the quotation numbering. The separate tender prefix exists in the code but is not used.",
    },
    {
      plain: "Deleting a tender hides it rather than erasing it.",
      technical: "Soft delete via `Tender.deletedAt`.",
    },
  ],
  connections: [
    { slug: "quotations", how: "Tenders sit in the quotation list and number series, and can be turned into standard or non-standard quotations." },
    { slug: "client-po", how: "A client PO can be registered against a tender through its order quotation." },
    { slug: "orders", how: "An order can be created straight from a tender's lines, with rates entered on the order screen." },
    { slug: "masters", how: "Lines pick products, materials and sizes from the catalogue." },
  ],
  gaps: [
    "Tender statuses are seldom updated in practice, so the status is not a reliable picture of where bids stand.",
    "Most tenders have only the organisation typed in, not a linked customer record, so matching tenders to clients relies on name comparison.",
  ],
  technical: [
    {
      heading: "Why an order quotation instead of a schema change",
      body: [
        "Client PO lines point at `QuotationItem`, and the open balance, PO acceptance, order, dispatch and invoice paths all build on quotation lines. Teaching every path a second source would have needed required foreign keys to become optional. Instead a tender gets one ordinary `Quotation` built from it, carrying the tender's own number (free, since the series is shared) and `sourceTenderId`.",
      ],
      files: ["src/lib/tenders/order-quotation.ts", "src/app/api/tenders/[id]/order-quotation/route.ts", "src/app/api/tenders/for-client/route.ts"],
    },
    {
      heading: "Routes and screens",
      body: [
        "List and create, detail with status transitions and edit, documents upload and delete. The quotation list includes tender rows only when no quotation-specific filter (status, revision, conversion, standard or non-standard category) is active, because a tender cannot answer those questions.",
      ],
      files: ["src/app/api/tenders/route.ts", "src/app/api/tenders/[id]/route.ts", "src/app/api/tenders/[id]/documents/route.ts", "src/app/(dashboard)/tenders/create/page.tsx", "src/app/(dashboard)/tenders/[id]/page.tsx", "src/lib/tenders/items.ts", "src/lib/quotations/listing.ts"],
    },
  ],
};
