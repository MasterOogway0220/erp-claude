import type { ModuleDoc } from "../types";

export const doc: ModuleDoc = {
  slug: "client-po",
  title: "Client P.O. Register",
  group: "Selling",
  summary:
    "Recording the client's purchase order against the quotation it came from, including partial orders, negotiated rates, charges, tax and delivery address.",
  purpose: [
    "When a client decides to buy, they send their own {{PO|purchase order}}. That document is the client's commitment, and it is what the company has to deliver against. The Client P.O. Register records it inside the ERP and ties every line back to the quotation line it came from.",
    "Clients often order only part of what was quoted, and order the rest later. The register therefore shows, for each quoted line, how much is still open (the balance), and lets staff order some or all of it. Quantity differences from the quotation are normal; price differences are recorded as a negotiated rate.",
    "This is also where the commercial details of the order are settled: extra charges such as freight or {{TPI}} charges and whether each is taxable, the {{GST}} split, the ship-to and bill-to addresses, the client's written delivery period and the date the company commits to deliver by.",
  ],
  whoUsesIt: "Sales and order-processing staff who receive the client's PO and register it.",
  screens: [
    { name: "Client P.O. Register", path: "/client-purchase-orders", what: "All registered client POs with status." },
    { name: "Register client PO", path: "/client-purchase-orders/create", what: "Pick the client and the quotation (or tender), load the open balance, enter ordered quantities and rates, charges, addresses, terms and attach the client's signed PO copy." },
    { name: "Client PO detail", path: "/client-purchase-orders/[id]", what: "The registered order, its lines, charges, terms and rate revision history." },
  ],
  flow: [
    {
      title: "Choose the client and the quotation",
      plain: "Staff pick the client, then the quotation the order is against. That client's tenders are listed too, shown as Tender quotations.",
      technical: "Choosing a tender calls `/api/tenders/[id]/order-quotation`, which builds (once) an ordinary quotation from it. See the Tenders module.",
    },
    {
      title: "Load the open balance",
      plain: "The screen shows each quoted line with how much is still available to order after earlier POs.",
      technical: "`/api/quotations/[id]/balance`.",
    },
    {
      title: "Enter what the client ordered",
      plain: "For each line, staff enter the client's PO line number, item code, quantity and rate. One quoted line can be split into several PO lines, for example two delivery lots. A line ordered short of the balance can carry a remark explaining why, and a rate different from the quotation is recorded as a negotiated rate with a reason.",
      technical: "Several `ClientPOItem` rows may share one `quotationItemId`. `firstOverBalance` in `src/lib/calc/cpo-balance.ts` stops the split parts together exceeding the balance. Rate changes create `RateRevision` rows.",
    },
    {
      title: "Add charges and tax",
      plain: "Six extra charges can be added: Freight, TPI Charges, Testing Charges, Packing and Forwarding, Insurance and Others. Each has a Taxable tick deciding whether GST applies to it. GST is split into CGST and SGST when the client is in the same state, or charged as IGST otherwise.",
      technical: "`src/lib/calc/cpo-charges.ts` lists the charges and flag names (three flags do not follow their amount names). Totals come from `src/lib/calc/cpo-totals.ts`. Foreign-currency orders can fetch an exchange rate from `/api/fx/rate`.",
    },
    {
      title: "Set addresses, delivery and terms",
      plain: "Staff choose the ship-to site and, if different, the bill-to party (a client with several GST registrations may invoice from a different entity). The client's delivery period is typed as written, such as 10 weeks, and the committed delivery date is worked out from it. The quotation's terms are copied in and can be edited for this order.",
      technical: "`deliveryScheduleToDate` derives the committed delivery date (PO date plus the period, upper bound of a range); a hand-edited date stops the derivation. Terms are stored as `ClientPOTerm` via `orderTermRows`.",
    },
    {
      title: "Attach the signed copy and save",
      plain: "The client's signed PO is uploaded and kept with the record. Saving gives the order its own CPO number and sets it to Registered.",
      technical: "The file is a `StoredFile` row in the {{database}}; its path is carried onto the sales order later. The {{API}} re-validates quantities and rates against the balance; the screen's checks are only a convenience.",
    },
  ],
  data: [
    { model: "ClientPurchaseOrder", plain: "The order header: client, quotation, client's PO number and date, charges and tax flags, totals, addresses, delivery period, committed date, status." },
    { model: "ClientPOItem", plain: "Each ordered line, linked to the quoted line, with the client's line number, quantity, rate and remarks." },
    { model: "ClientPOTerm", plain: "The order's own terms, copied from the quotation and then edited." },
    { model: "RateRevision", plain: "A history of rates changed from the quoted price, with the reason." },
    { model: "CustomerDispatchAddress", plain: "The ship-to and bill-to sites." },
  ],
  rules: [
    {
      plain: "The total ordered across all POs can never exceed what was quoted for a line.",
      technical: "Enforced on the server in `POST /api/client-purchase-orders`, including for split lines.",
    },
    {
      plain: "Status starts at Registered and becomes Accepted when the company issues its PO acceptance.",
      technical: "Set by `src/lib/po-acceptance/advance-cpo.ts`, from whichever of the three acceptance routes issues it.",
    },
    {
      plain: "A cancelled or fully fulfilled client PO can no longer be edited.",
      technical: "`PUT /api/client-purchase-orders/[id]` refuses those statuses.",
    },
    {
      plain: "Client PO numbers are given per company and financial year with the prefix CPO.",
    },
    {
      plain: "Each company sees only its own client POs and their rate history.",
      technical: "Company-scoped with `companyFilter(companyId)`; rate revisions are scoped through their parent PO.",
    },
  ],
  connections: [
    { slug: "quotations", how: "Every client PO line points to a quoted line, and the quotation's open balance shrinks as POs are registered." },
    { slug: "tenders", how: "A PO against a tender goes through the tender's order quotation." },
    { slug: "po-acceptance", how: "The company's formal acceptance letter is issued against this record and moves it to Accepted." },
    { slug: "orders", how: "The order is created from an accepted client PO and inherits its lines, addresses, delivery period and signed copy." },
  ],
  gaps: [
    "The statuses Partially fulfilled and Fully fulfilled exist, and the sales dashboard reads them, but no screen or route currently moves a client PO into them automatically. In practice a client PO stays Accepted.",
    "Email to the client is not sent from this screen; the formal reply is the PO acceptance letter.",
  ],
  technical: [
    {
      heading: "Calculation helpers",
      body: [
        "The charges list, balance check and totals are small tested modules so the create screen, the API and the PO acceptance letter all compute the same figures. The PO acceptance letter reads its totals from the client PO, so the page adds up.",
      ],
      files: ["src/lib/calc/cpo-charges.ts", "src/lib/calc/cpo-totals.ts", "src/lib/calc/cpo-balance.ts", "src/lib/calc/po-vs-quotation.ts"],
    },
    {
      heading: "Routes and screens",
      body: [
        "The create page is about 1,900 lines and handles both ordinary and tender quotations. The list and create route allocates the CPO number and writes an audit row; the detail route edits; the rate-revisions route reads negotiated rate history.",
      ],
      files: ["src/app/(dashboard)/client-purchase-orders/create/page.tsx", "src/app/api/client-purchase-orders/route.ts", "src/app/api/client-purchase-orders/[id]/route.ts", "src/app/api/client-purchase-orders/[id]/rate-revisions/route.ts"],
    },
  ],
};
