# prisma/schema.prisma

> 115 models and 44 enums — the whole data model. This is the map of the
> business; read it before anything else.

## Why this exists

Everything else in the codebase is a view onto these tables. The schema encodes
the company's actual process — enquiry to quotation to order to procurement to
inspection to dispatch to invoice — and the shape of it is the shape of the
business.

## The spine

The document chain, in the order paperwork actually moves. Following this one
path explains most of the schema:

```
Quotation ──► ClientPurchaseOrder ──► POAcceptance ──► SalesOrder
                                                          │
                        ┌─────────────────────────────────┤
                        ▼                                 ▼
              PurchaseRequisition                WarehouseIntimation (MPR)
                        │                                 │
                       RFQ                          InspectionPrep
                        │                                 │
                 VendorQuotation                   InspectionOffer
                        │                                 │
              ComparativeStatement                   Inspection
                        │                                 │
                  PurchaseOrder                       QCRelease
                        │                                 │
                GoodsReceiptNote ──► InventoryStock ──────┤
                                                          ▼
                                              PackingList ─► DispatchNote
                                                                 │
                                                              Invoice
                                                                 │
                                                          PaymentReceipt
```

The right branch prepares and certifies material; the left branch buys what
stock cannot cover. Both converge on dispatch.

## Model groups

### Masters (~25)
`CustomerMaster`, `VendorMaster`, `ProductSpecMaster`, `SizeMaster`,
`MaterialCodeMaster`, `EmployeeMaster`, `WarehouseMaster`, `BuyerMaster`,
`CustomerDispatchAddress`, `PaymentTermsMaster`, `DeliveryTermsMaster`,
`DimensionalStandardMaster`, `InspectionAgencyMaster`, `TestingMaster`,
`AdditionalSpecOption`, `OfferTermTemplate`, `DepartmentMaster`, …

**`ProductSpecMaster` is the catalogue** — 3,557 rows of product × material ×
category, loaded from the client's Excel by `scripts/seed-new-masters.ts`. It
is deliberately **not company-scoped**: the physical steel is the same whichever
of the three companies sells it.

**`SizeMaster` is pipes only** (344 rows). Fitting and flange sizes are strings
baked into `src/lib/fitting-flange-sizes.ts` at build time.

### Sales
`Quotation` → `QuotationItem` / `QuotationTerm`, `Tender` → `TenderTerm`,
`ClientPurchaseOrder` → `ClientPOItem`, `POAcceptance`, `SalesOrder` →
`SalesOrderItem`, `OrderProcessingItem`, `StockReservation`.

**`Quotation` is the largest model** and the most revised. Revisions share a
`quotationNo` and increment `version`, linked by `parentQuotationId`.
`Quotation.remarks` (TEXT, added 2026-09-19) is the customer-facing
"Remarks:" line the client's QTN-Rev.2 sheet reserves between the Total row
and OFFER TERMS — not to be confused with `approvalRemarks` (internal
approval note), `revisionNotes` or `lossNotes`.

`ClientItemMaster` (2026-09-19) holds the customer's own item IDs used on
non-standard quotations, unique per `(customerId, itemNo)`; lines reference
it by text (`QuotationItem.materialCodeLabel`), never by FK.

### Purchase
`PurchaseRequisition` → `PRItem`, `RFQ` → `RFQVendor` → `VendorQuotation`,
`ComparativeStatement` → `CSEntry`, `PurchaseOrder` → `POItem`,
`SupplierQuotation` + charges + documents, `RateRevision`.

### Inventory and warehouse
`GoodsReceiptNote` → `GRNItem`, `InventoryStock`, `PipeMaterialDetail`,
`HeatEntry`, `StockIssue`, `WarehouseIntimation` → `WarehouseIntimationItem`,
`WarehouseItemDetail`, `WarehouseLocation`.

### Quality (the largest cluster, ~20)
`Inspection` → `InspectionParameter`, `InspectionPrep`, `InspectionOffer` →
`InspectionOfferItem` → `InspectionOfferItemHeat`, `QCRelease`, `NCR`,
`LabLetter`, `LabReport`, and the MTC family: `MTCCertificate` →
`MTCCertificateItem` → chemical / mechanical / impact results, against
`MTCMaterialSpec` → element and property definitions.

The MTC cluster is big because a mill certificate is a structured document —
declared composition and properties per grade, then measured results per heat,
each comparable against the spec.

### Dispatch and finance
`PackingList` → `PackingListItem`, `DispatchNote`, `Invoice` → `InvoiceItem`,
`PaymentReceipt`, email logs.

### Platform
`User`, `CompanyMaster`, `AuditLog`, `DocumentSequence`, `Alert`, `EmailOtp`,
`StoredFile`, `FinancialYear`.

`CompanyMaster` also carries the SaaS plan (since 2026-12-05): `status`
(`CompanyStatus`: TRIAL / ACTIVE / SUSPENDED, default ACTIVE), `trialEndsAt`,
`maxUsers` (null = unlimited), `enabledModules` (JSON array in LongText,
null = every module) and the company's own `brandColor`. Existing companies
are ACTIVE with no limits. Rules: `src/lib/platform/modules.ts`.

`User.isSandbox` marks the sandbox login, whose queries run on `sbx_<Table>`
copies of every table in this schema. Those copies live in the same database
but are **not models** — they are created by `src/lib/sandbox/refresh.ts`, so
`prisma db push` reports them as drift. See
[the sandbox module](../src/lib/sandbox/README.md).

## Conventions that hold across the schema

### Company scoping
Most models carry a nullable `companyId`. Three companies share this database.
Queries apply `companyFilter(companyId)` from `rbac.ts` — **it is per query, not
enforced by the database**, so a missing filter silently leaks across tenants.

Catalogue masters deliberately opt out; see above.

### Soft delete
About 18 models carry `deletedAt`; **Quotation** and **Tender** use it (Tender's column is migration `20261005092000_tender_soft_delete`): deleting a
DRAFT quotation sets `deletedAt` (`softDeleteData` in
`src/lib/soft-delete.ts`) and every quotation read filters `deletedAt: null`.
Masters do not soft-delete. **No middleware enforces the filter** — every query
opts in. `@@unique([quotationNo, version])` still covers deleted rows, so a
deleted draft's revision number is never reused.

### Denormalised snapshots
Document items copy `product`, `material`, `sizeLabel`, `additionalSpec` as
**strings** rather than pointing at the master. Deliberate: a quotation issued
three years ago must print exactly as issued even if the master has since
changed. Where a real FK exists (`QuotationItem.sizeId`, `materialCodeId`) it
is for lookups, not for rendering.

### Money
`Decimal` with explicit precision — `@db.Decimal(14, 2)` for amounts,
`(10, 3)` for quantities, `(12, 2)` for rates, `(10, 4)` for weights. Never
`Float`.

**`QuotationItem.unitRate` is nullable, and the null is load-bearing.** `NULL`
means nobody has priced the line yet (the price gate blocks approval); `0`
means deliberately quoted at zero. A third state, `isRegret`, means we decline
to quote that line at all — it prints `REGRET` on the PDF and contributes
nothing to the total. Code that reads a quotation rate must not collapse
`NULL` into `0`. Every other `unitRate` in the schema (`POItem`,
`SalesOrderItem`, `InvoiceItem`, …) is still non-null: those documents only
exist once a price is agreed. See `src/lib/quotations/pricing.ts`.

### The order-processing chain (what the client asked for, and who hears it)

`OrderProcessingItem` hangs off a `SalesOrderItem` and records what must be
done to that line beyond supplying the right pipe: TPI, VDI/hydro witness
percentages, lab tests, NDT, PMI, coating, hot-dip galvanising, screwed ends,
colour coding, `additionalPipeSpec` (what is stencilled ON the pipe) and
`additionalSpec` (what the product must COMPLY with — a different thing, and
routinely a different value). `otherLabTests` is free text for a test outside
the eleven standard ones. `additionalSpec` and `otherLabTests` are TEXT
(migration `20261005091000_processing_text_columns`): pasted spec clauses
run past 191 characters, and the live MySQL truncates instead of failing.

Those requirements reach the warehouse through `WarehouseIntimation`. They now
also reach procurement: `PRItem.technicalRequirements` holds them rendered as
text, written when the requisition is raised, and shown on the PR, the RFQ and
the vendor PO. Before that column existed, purchase saw only product / material
/ size and could buy material that could not pass the client's inspection.

`SalesOrder.orderInspectionType` is the order-level version of the same choice
(TPI/client QA vs NPIPE's own QA) and acts as the default for its items.

`SalesOrderItem.poSlNo` / `poItemCode` are the client's own line number and
item code, copied from `ClientPOItem` when the sales order is created, so
Order Processing does not ask for them a second time.

`OrderProcessingItem.labTestingBy` (`INHOUSE` / `TPI_AGENCY`) and
`labTestingAgencyId` (FK to `InspectionAgencyMaster`) say who carries out the
line's lab testing. That is separate from `tpiType`, which says who does the
inspection; before these columns, testing had no "who" at all.
`ClientPOItem.itemDescription` and `SalesOrderItem.itemDescription` (TEXT)
carry a non-standard line's own description, copied from
`QuotationItem.itemDescription`; its `product` reads only "Non-Standard Item".
All four columns are from migration
`20261006110000_processing_testing_and_line_descriptions`.

`SalesOrderItem.quotationItemId` (FK to `QuotationItem`, ON DELETE SET NULL,
nullable) is the quoted line an order line came from: copied from
`ClientPOItem.quotationItemId` when an order is made from a client PO, sent by
the Create Order screen for lines taken from a quotation. Several order lines
can share one when the client split a quoted line. The order Review step
compares each line with it instead of pairing lines by S.No. Null on lines
added by hand and on orders made before the Create Order screen started
sending it (6 Oct 2026 on the sandbox, 8 Oct 2026 for everyone else).

### Client PO registration

`ClientPurchaseOrder.deliverySchedule` is the client's written delivery period
("10 weeks"), not a date; `committedDeliveryDate` is what we commit to, derived
from it at registration. `contactEmail` / `contactPhone` are the contact for
**this order**, which is not necessarily the customer master's default.

`ClientPOTerm` holds the order's own terms and conditions: copied from the
quotation's offer terms at registration, then edited for the order; the ticked
ones print on the PO acceptance letter (migration
`20261005094000_client_po_terms`). `billingAddressText` / `dispatchAddressText`
hold a typed one-off address, used instead of the saved-site FK, which stays
null; `otherChargesDescription` (also on `POAcceptance`) says what the
"Others" charge is (migration `20261005093000_cpo_other_charge_and_address_text`).

`TenderTerm` is the same idea for a tender: its terms and conditions, started
from the Offer Terms list or the customer's defaults, edited on the tender,
and copied into a quotation raised from it (migration
`20261006100000_tender_terms`). Unlike `ClientPOTerm` it keeps `isCustom` — a
row added with "Add Custom Term" stays renamable and removable — and its
`termValue` is VARCHAR(191) like `QuotationTerm`'s, so a copied value always
fits (the live MySQL is non-strict and would cut a longer one silently).

The six additional charges each have an amount and a `*TaxApplicable` flag
(on both `ClientPurchaseOrder` and `POAcceptance`) deciding whether it joins
the GST base. The flags default to true (migration
`20261005090000_charge_tax_default_true`). Three flag names do not follow the
amount name — `tpiTaxApplicable`, `testingTaxApplicable`,
`packingTaxApplicable` — see `src/lib/calc/cpo-charges.ts`.

`dispatchAddressId` and `billingAddressId` both point at
`CustomerDispatchAddress` under different relation names
(`CPODispatchAddress`, `CPOBillingAddress`): a client with more than one GST
registration invoices from a different entity than the site it ships to. Null
billing address = the customer master address.

`clientPoDocumentPath` holds the client's signed P.O. copy (a `StoredFile`
path), carried onto `SalesOrder.customerPoDocument`.

`ClientPOItem.qtyRemark` explains a part-order, the way `rateRemark` and
`RateRevision` explain a negotiated price.

### JSON in text columns
`EmployeeMaster.moduleAccess`, `OrderProcessingItem.ndtTests` and
`requiredLabTests`, `Quotation.changeSnapshot` hold JSON in `LongText`. Parse
defensively — `Array.isArray()` on a JSON *string* is false, which is exactly
the bug `parseModuleAccess` exists to prevent.

### Document numbering
Documents carry a unique human number (`quotationNo`, `poNo`, `cpoNo`) from
`DocumentSequence` via `src/lib/document-numbering.ts`, per company and
financial year.

## Domain notes

- **NB / SCH** — nominal bore and schedule identify a pipe.
- **MTC** — Mill Test Certificate, the mill's proof of a heat's chemistry and
  properties. The single most important document in the chain.
- **Heat number** — identifies a batch of molten steel, stamped on the pipe and
  linking it to its MTC. `HeatEntry` and `PipeMaterialDetail` carry it; this is
  what makes physical traceability work.
- **TPI** — Third Party Inspection agency, nominated by the client.
- **MPR** — Material Preparation Request (`WarehouseIntimation`).
- **CPO / POA** — Client Purchase Order and its Acceptance.
- **L1/L2/L3** — vendor ranking by total landed cost on a comparative
  statement.

## Gotchas and constraints

- **`prisma migrate dev` does not work.** The host denies `CREATE DATABASE`, so
  Prisma cannot build its shadow database. Every migration here was
  hand-written and applied with `prisma migrate deploy`, then verified with
  `SHOW COLUMNS`. See `docs/code/prisma/migrations.md`.
- **MariaDB, not MySQL or Postgres** — via `@prisma/adapter-mariadb`.
- **`VendorMaster` has no `code` field** — just `id` and `name`. A recurring
  wrong assumption.
- **`PRStatus` is `DRAFT / PENDING_APPROVAL / APPROVED / REJECTED /
  PO_CREATED`** — not "CONVERTED".
- **Stock lifecycle:** `UNDER_INSPECTION` → `ACCEPTED` / `REJECTED` / `HOLD` →
  `RESERVED` → `DISPATCHED`.
- **`POStatus` gained three vendor milestones** (`ACKNOWLEDGED`,
  `IN_PRODUCTION`, `READY_FOR_DISPATCH`) between `SENT_TO_VENDOR` and receipt.
- **`FittingMaster` and `FlangeMaster` are retired** — kept only for historical
  FKs. Fittings and flanges now live in `ProductSpecMaster` with category
  `FITTINGS` / `FLANGES`.
- **No minimum stock level exists anywhere**, so stock-replenishment PRs cannot
  be suggested automatically.
- Cascades are sparse. Most child rows use `onDelete: Cascade` from their
  parent document; masters do not cascade, by design.

## Related

- `docs/code/prisma/migrations.md` — the hand-written migration procedure.
- `prisma/migrations/20260822090000_order_processing_gaps` — the columns
  described under "the order-processing chain" and "client PO registration".
- `src/lib/business-logic/technical-requirements.ts` — what
  `PRItem.technicalRequirements` contains.
- `src/lib/prisma.ts` — the client and its pool limits.
- `src/lib/rbac.ts` — `companyFilter`.
- `src/lib/soft-delete.ts`
- `src/lib/document-numbering.ts`
- `graphify-out/GRAPH_REPORT.md` — generated structural view.

## Company login links (2026-12-05)
`CompanyMaster.loginSlug` (unique, VarChar 60) and `customDomain` (unique, VarChar 253), both nullable. Migration `20261205130000_company_login_link`. NULL for every existing company, so nothing changes until the super admin creates a link.

## Document numbers per company (2026-12-05)
Every document-number column (soNo, poNo, invoiceNo, ... 24 of them) is unique per company (`@@unique([companyId, <no>])`), and Quotation is `@@unique([companyId, quotationNo, version])`. `DocumentSequence.useStoredFormat` marks counters of console-onboarded companies. Migration `20261205140000_document_numbers_per_company`.

## Per-company catalog (2026-12-05)
`CompanyMaster.ownCatalog` (default false). `UomMaster` and `TaxMaster` gain nullable `companyId`. Unique per company: `UomMaster(companyId, code)`, `LengthMaster(companyId, label)`, `DimensionalStandardMaster(companyId, code)`, `AdditionalSpecOption(companyId, product, specName)`. Migration `20261205150000_per_company_catalog`.
