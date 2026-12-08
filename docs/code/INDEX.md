# Code documentation index

Companion explainers for every code file, mirroring the source tree. See
[CONVENTIONS.md](./CONVENTIONS.md) for structure and depth, and the repo root
`CLAUDE.md` for the standing rule that keeps them true.

## Coverage: 637 / 637 ✅

Every `.ts`, `.tsx` and `.prisma` file under `src/`, `prisma/` and `scripts/`
has a doc at the mirrored path. Test files are covered by the doc for what they
test.

| Area | Files | Depth |
|---|---:|---|
| `src/lib` | 67 | Hand-written throughout |
| `prisma` + `scripts` | 12 | Hand-written |
| `src/components` | 44 | Hand-written for shared/layout/wizard; grouped for `ui/` |
| Root, hooks, auth, layouts | 13 | Hand-written |
| `src/app/api` | 213 | Hand-written module READMEs + per-route facts |
| `src/app/(dashboard)` | 159 | Hand-written module READMEs + per-page facts |

### Two levels of depth, deliberately

**Hand-written** — every file carrying a real decision: the whole of
`src/lib`, the schema, the scripts, the shared components, and a README for
every API and page module. These record *why* the code exists, the defect that
caused it where there was one, and the domain a newcomer will not know.

**Module README + per-file facts** — the long tail of CRUD routes and list
pages. The module README carries the domain and the shared pattern; each file's
doc states what is true of that file specifically: which models it touches,
which methods it exposes, whether it is company-scoped, whether it transacts,
sends mail, renders a PDF or stores an upload — plus the project-wide caveats
that apply to it.

That split is intentional. Two hundred near-identical CRUD routes do not each
need a page of prose, and padding them would produce documents that look
authoritative, need maintaining, and teach nothing.

## Start here

1. [`prisma/schema.prisma`](./prisma/schema.prisma.md) — the document chain
   and all 115 models. **Read this first.**
2. [`src/app/api/README.md`](./src/app/api/README.md) — the pattern every route
   follows.
3. [`src/lib/masters/spec-import.ts`](./src/lib/masters/spec-import.ts.md) —
   the Excel layout trap, and the domain glossary.
4. [`src/components/layout/sidebar.tsx`](./src/components/layout/sidebar.tsx.md)
   — `navSections` is the definitive list of what the system does.

## Module overviews

**API** — [quotations](./src/app/api/quotations/README.md) ·
[masters](./src/app/api/masters/README.md) ·
[quality](./src/app/api/quality/README.md) ·
[purchase](./src/app/api/purchase/README.md) ·
[dispatch](./src/app/api/dispatch/README.md) ·
[inventory](./src/app/api/inventory/README.md) ·
[reports](./src/app/api/reports/README.md) ·
[sales-orders](./src/app/api/sales-orders/README.md) ·
[client POs](./src/app/api/client-purchase-orders/README.md) ·
[PO acceptance](./src/app/api/po-acceptance/README.md) ·
[warehouse](./src/app/api/warehouse/README.md) ·
[MTC](./src/app/api/mtc/README.md) ·
[tenders](./src/app/api/tenders/README.md) ·
[auth](./src/app/api/auth/README.md) ·
[alerts](./src/app/api/alerts/README.md) ·
[search](./src/app/api/search/README.md) ·
[tracking](./src/app/api/po-tracking/README.md) ·
[admin](./src/app/api/admin/README.md) ·
[superadmin](./src/app/api/superadmin/README.md)

**Pages** — [quotations](./src/app/(dashboard)/quotations/README.md) ·
[masters](./src/app/(dashboard)/masters/README.md) ·
[purchase](./src/app/(dashboard)/purchase/README.md) ·
[quality](./src/app/(dashboard)/quality/README.md) ·
[inventory](./src/app/(dashboard)/inventory/README.md) ·
[dispatch](./src/app/(dashboard)/dispatch/README.md) ·
[sales](./src/app/(dashboard)/sales/README.md) ·
[reports](./src/app/(dashboard)/reports/README.md) ·
[super admin console](./src/app/(platform)/README.md)

**Other** — [UI primitives](./src/components/ui/README.md) ·
[PDF templates](./src/lib/pdf/README.md) ·
[order wizard](./src/components/order-wizard/README.md) ·
[quotation item editor](./src/components/quotations/standard-items-editor.tsx.md) ·
[migrations](./prisma/migrations.md)

---

## src/lib — complete

### Storage
- [`storage/signatures.ts`](./src/lib/storage/signatures.ts.md) — which file
  types may be stored, by leading bytes.
- [`storage/policy.ts`](./src/lib/storage/policy.ts.md) — size cap, image
  downscaling, and the measured case for compressing only when it wins.
- [`storage/files.ts`](./src/lib/storage/files.ts.md) — files as database rows;
  why disk storage silently lost every upload on Vercel.

### Inventory entry
- [`inventory/stock-rows.ts`](./src/lib/inventory/stock-rows.ts.md) — validates
  a stock line and plans an Excel import; same heat on two racks is two lines.
- [`inventory/stock-write.ts`](./src/lib/inventory/stock-write.ts.md) — duplicate
  lookup and insert shared by add and import.

- [`pagination.ts`](./src/lib/pagination.ts.md) — `pageSize` to a row limit for list endpoints.
- [`stale-build.ts`](./src/lib/stale-build.ts.md) — recognises a tab running the previous deployment, so the error screen can reload it.
- [`stale-build.ts`](./src/lib/stale-build.ts.md) — recognises a tab running the previous deployment, so the error screen can reload it.

### Auth and access
- [`auth/secret-equal.ts`](./src/lib/auth/secret-equal.ts.md) — constant-time
  compare for cron, setup and health secrets.
- [`auth.ts`](./src/lib/auth.ts.md) — NextAuth config, 2FA hook, the JWT
  callbacks and the absolute session cap.
- [`rbac.ts`](./src/lib/rbac.ts.md) — API gate and company scoping. **Role
  enforcement is disabled by owner decision**, except `userWriteError`, which
  stops non-SUPER_ADMINs granting or editing SUPER_ADMIN (tested by
  `rbac.user-write.test.ts`).
- [`access/module-access.ts`](./src/lib/access/module-access.ts.md) — grant
  parsing and sidebar visibility; same disablement.
- [`auth/otp-policy.ts`](./src/lib/auth/otp-policy.ts.md) — the 2FA rules and
  why admins are exempt.
- [`auth/otp.ts`](./src/lib/auth/otp.ts.md) — issue and verify.
- [`auth/otp-client.ts`](./src/lib/auth/otp-client.ts.md) — browser step 1;
  why its failure path is a security boundary.
- [`auth/db-down.ts`](./src/lib/auth/db-down.ts.md) — why a database outage
  used to read as "invalid password", and how the login screen now tells them
  apart.
- [`validators/auth.ts`](./src/lib/validators/auth.ts.md) — password policy.

### Quotations
- [`quotations/client-items.ts`](./src/lib/quotations/client-items.ts.md) —
  why the customer's item IDs on non-standard quotations remember themselves.
- [`quotations/currency.ts`](./src/lib/quotations/currency.ts.md) — update
  currency resolution, the blank Currency-term fill (both born from live
  incidents), and keeping a copied Currency term on the document's currency.
- [`quotations/deal-owner.ts`](./src/lib/quotations/deal-owner.ts.md) — why an
  omitted field must not mean "erase this".
- [`quotations/display.ts`](./src/lib/quotations/display.ts.md) — size and
  inquiry-number formatting.
- [`quotations/listing.ts`](./src/lib/quotations/listing.ts.md) — revision
  collapsing and tender inclusion.
- [`quotations/terms.ts`](./src/lib/quotations/terms.ts.md) — read a
  quotation's "Payment" / "Delivery" offer-term row by name; shape edited
  term lists for storage on a client PO or a tender.
- [`tenders/items.ts`](./src/lib/tenders/items.ts.md) — BOQ line rows for
  tender create and tender edit.
- [`tenders/order-quotation.ts`](./src/lib/tenders/order-quotation.ts.md) —
  registering a client PO against a tender quotation: client matching and the
  order quotation built from the tender.
- [`quotations/pricing.ts`](./src/lib/quotations/pricing.ts.md) — the price
  gate.
- [`quotations/item-rows.ts`](./src/lib/quotations/item-rows.ts.md) — the
  one mapping from editor lines to `QuotationItem` rows.
- [`quotations/past-quote-match.ts`](./src/lib/quotations/past-quote-match.ts.md)
  — when an earlier quotation counts as a line's past quote: given to the
  client, and same product / material / spec / size.

### Masters and calculation
- [`masters/spec-import.ts`](./src/lib/masters/spec-import.ts.md) — the
  sectioned column-pool Excel layout. **Read before touching any master
  import.**
- [`masters/product-names.ts`](./src/lib/masters/product-names.ts.md) — the
  trimmed, case-blind product key the product picker de-duplicates on.
- [`fitting-flange-sizes.ts`](./src/lib/fitting-flange-sizes.ts.md) —
  **generated**; the size pools and product routing.
- [`weight-calculation.ts`](./src/lib/weight-calculation.ts.md)
- [`dates.ts`](./src/lib/dates.ts.md) — local-calendar date formatting for
  date inputs; why `toISOString()` shifted dates a day.
- [`calc/po-totals.ts`](./src/lib/calc/po-totals.ts.md) — GST split and landed
  totals.
- [`calc/cpo-charges.ts`](./src/lib/calc/cpo-charges.ts.md) — client PO
  additional charges and their real tax-flag field names.
- [`calc/cpo-totals.ts`](./src/lib/calc/cpo-totals.ts.md) — totals worked the
  client PO's way (GST only on charges ticked taxable, rounded to the rupee).
- [`calc/cpo-balance.ts`](./src/lib/calc/cpo-balance.ts.md) — split client PO
  lines must together fit the quoted balance.
- [`calc/po-vs-quotation.ts`](./src/lib/calc/po-vs-quotation.ts.md) — an
  order's lines against the quoted lines they came from (split parts summed),
  for the order Review step.
- [`amount-in-words.ts`](./src/lib/amount-in-words.ts.md) — Indian vs Western
  grouping.
- [`document-numbering.ts`](./src/lib/document-numbering.ts.md) — the counter
  and its race condition.
- [`fx/get-rate.ts`](./src/lib/fx/get-rate.ts.md)

### Purchase and orders
- [`purchase/po-milestones.ts`](./src/lib/purchase/po-milestones.ts.md)
- [`purchase/pr-item-fields.ts`](./src/lib/purchase/pr-item-fields.ts.md) — the
  one reader for a requisition line, after the RFQ screens spent a while reading
  field names `PRItem` does not have.
- [`purchase/rfq-reminders.ts`](./src/lib/purchase/rfq-reminders.ts.md)
- [`po-acceptance/advance-cpo.ts`](./src/lib/po-acceptance/advance-cpo.ts.md)
- [`po-acceptance/letter.ts`](./src/lib/po-acceptance/letter.ts.md) — one
  include + mapper for the acceptance letter, shared by the PDF and email routes.
- [`business-logic/auto-pr-generation.ts`](./src/lib/business-logic/auto-pr-generation.ts.md)
- [`business-logic/technical-requirements.ts`](./src/lib/business-logic/technical-requirements.ts.md)
  — carries the client's inspection/testing requirements from Order Processing
  to the PR, the RFQ and the vendor PO.
- [`business-logic/po-variance-detection.ts`](./src/lib/business-logic/po-variance-detection.ts.md)
- [`business-logic/e-invoice-generator.ts`](./src/lib/business-logic/e-invoice-generator.ts.md)
- [`validators/business-rules.ts`](./src/lib/validators/business-rules.ts.md)
- [`constants/order-processing.ts`](./src/lib/constants/order-processing.ts.md)
- [`constants/supplier-quotations.ts`](./src/lib/constants/supplier-quotations.ts.md)

### Quality and warehouse
- [`quality/qap.ts`](./src/lib/quality/qap.ts.md) — QAP rules and the test
  glossary.
- [`quality/witness-percent.ts`](./src/lib/quality/witness-percent.ts.md) —
  whole-number witness % for Int columns on a non-strict MySQL.
- [`location-tag.ts`](./src/lib/location-tag.ts.md)

### PDF — [shared notes](./src/lib/pdf/README.md)
Every PDF is rendered in-process by `@react-pdf/renderer`. Chromium and
Puppeteer were removed once the last route was migrated, so there is no browser
binary in the deployment any more.

**Shared layers**
- [`pdf/primitives.tsx`](./src/lib/pdf/primitives.tsx.md) — shared react-pdf
  building blocks: Indian digit grouping, and the cell borders that stop a
  react-pdf table doubling its rules.
- [`pdf/bordered-doc.tsx`](./src/lib/pdf/bordered-doc.tsx.md) — chrome for the "bordered form" family (inspection
  offers, packing lists): outer box, title bar, reference grid, generic typed
  table with a repeating header, totals row, signature blocks.

**Documents**
- [`pdf/quotation-pdf.tsx`](./src/lib/pdf/quotation-pdf.tsx.md)
- [`pdf/issue-slip-pdf.tsx`](./src/lib/pdf/issue-slip-pdf.tsx.md)
- [`pdf/po-acceptance-pdf.tsx`](./src/lib/pdf/po-acceptance-pdf.tsx.md) — the
  PO acceptance letter download; the HTML twin stays for the email.
- [`pdf/lab-letter-pdf.tsx`](./src/lib/pdf/lab-letter-pdf.tsx.md) — the covering letter sent to an
  external testing lab with a batch of material.
- [`pdf/client-status-report-pdf.tsx`](./src/lib/pdf/client-status-report-pdf.tsx.md) — order progress per line,
  on the 297x230mm sheet customers already receive.
- [`pdf/inspection-offer-pdf.tsx`](./src/lib/pdf/inspection-offer-pdf.tsx.md) — offer, length tally, colour code and
  criteria checklist.
- [`pdf/packing-list-pdf.tsx`](./src/lib/pdf/packing-list-pdf.tsx.md) — travels with a consignment for
  physical verification at dispatch.
- [`pdf/invoice-pdf.tsx`](./src/lib/pdf/invoice-pdf.tsx.md) — GST tax invoice.
- [`pdf/purchase-order-pdf.tsx`](./src/lib/pdf/purchase-order-pdf.tsx.md) — the buying-side mirror of a
  quotation, including its revision banner.
- [`pdf/mtc-certificate-pdf.tsx`](./src/lib/pdf/mtc-certificate-pdf.tsx.md) — mill test certificate.
- [`pdf/dossier-pdf.tsx`](./src/lib/pdf/dossier-pdf.tsx.md) — the dispatch dossier, and the dispatch-note bundle
  rendered from a narrower section list.
- [`pdf/dossier-data.ts`](./src/lib/pdf/dossier-data.ts.md) — the one traversal both dossier routes share.

**HTML templates still in use** (browser preview / print, no Chromium)
- [`pdf/print-wrapper.ts`](./src/lib/pdf/print-wrapper.ts.md)
- [`pdf/quotation-standard-template.ts`](./src/lib/pdf/quotation-standard-template.ts.md)
- [`pdf/quotation-nonstandard-template.ts`](./src/lib/pdf/quotation-nonstandard-template.ts.md)
- [`pdf/po-acceptance-template.ts`](./src/lib/pdf/po-acceptance-template.ts.md)
- [`pdf/issue-slip-template.ts`](./src/lib/pdf/issue-slip-template.ts.md)
- [`pdf/client-status-report-template.ts`](./src/lib/pdf/client-status-report-template.ts.md) —
  now only the HTML preview route and the `ClientStatusReportData` type.

### Data fetching (src/hooks)
- [`hooks/use-api-query.ts`](./src/hooks/use-api-query.ts.md) — the one way screens read from this app's API:
  a cached `useQuery` wrapper, `ApiError` carrying the HTTP status, a
  debounce helper for search keys, and `useInvalidate` for post-write
  refreshes.
- [`hooks/use-masters.ts`](./src/hooks/use-masters.ts.md) — one shared, cached read per master list. The
  customer master alone was being fetched from fourteen screens.
- [`hooks/use-units.ts`](./src/hooks/use-units.ts.md) — UOM codes, now
  sharing the Unit Master screen's cache entry.
- [`hooks/use-logout.ts`](./src/hooks/use-logout.ts.md) — empties the cache
  before signing out. Sessions run 30 idle days and in practice end here,
  and the terminals are shared.

### Platform (SaaS operator console)
The ERP is sold to many companies; `SUPER_ADMIN` is the operator, each
`CompanyMaster` row is one customer.
- [`(platform)/`](./src/app/(platform)/README.md): `/superadmin` pages (overview,
  companies, onboarding, company detail).
- [`lib/platform/`](./src/lib/platform/README.md): `requireSuperAdmin()`, per-company
  usage stats, company zod schemas.
- [`components/platform/`](./src/components/platform/README.md): console shell,
  Open dashboard button.
- Plans: [`modules.ts`](./src/lib/platform/modules.ts.md) (sellable modules, trial,
  suspension), [`seats.ts`](./src/lib/platform/seats.ts.md) (user limit),
  [`brand.ts`](./src/lib/platform/brand.ts.md) +
  [`company-brand.tsx`](./src/components/layout/company-brand.tsx.md) (company brand colour),
  [`use-active-company.ts`](./src/hooks/use-active-company.ts.md) +
  [`api/company/active`](./src/app/api/company/active/route.ts.md).
- Company login links: [`login-link.ts`](./src/lib/platform/login-link.ts.md) (rules),
  [`login-company.ts`](./src/lib/platform/login-company.ts.md),
  [`company-login-form.tsx`](./src/components/auth/company-login-form.tsx.md),
  [`/c/[slug]/login`](./src/app/(auth)/c/[slug]/login/page.tsx.md),
  [`/domain-login`](./src/app/(auth)/domain-login/page.tsx.md) (custom domains),
  [`api/public/company-logo`](./src/app/api/public/company-logo/[slug]/route.ts.md),
  [`api/superadmin/companies/[id]/access`](./src/app/api/superadmin/companies/[id]/access/route.ts.md),
  [`login-access.tsx`](./src/components/platform/login-access.tsx.md) (console section).
- Delete company: [`delete-company.tsx`](./src/components/platform/delete-company.tsx.md) (console section),
  [`delete-company-route.test.ts`](./src/lib/platform/delete-company-route.test.ts.md).
- [`scripts/set-super-admin.ts`](./scripts/set-super-admin.ts.md): create or reset the platform operator account.
- Per-company catalog: [`catalog-scope.ts`](./src/lib/masters/catalog-scope.ts.md) (who sees which rows),
  [`catalog-templates.ts`](./src/lib/masters/catalog-templates.ts.md) +
  [`catalog-import.ts`](./src/lib/masters/catalog-import.ts.md) (Excel templates and parsing),
  [`api/masters/catalog-import`](./src/app/api/masters/catalog-import/[kind]/route.ts.md),
  [`catalog-import.tsx`](./src/components/masters/catalog-import.tsx.md) (upload dialog).
- [`api/superadmin/`](./src/app/api/superadmin/README.md) and
  [`api/company/switch`](./src/app/api/company/switch/route.ts.md) (audited entry
  into a customer's workspace).

### Infrastructure
- [`cache/master-cache.ts`](./src/lib/cache/master-cache.ts.md) — server-side
  caching for the master lists, keyed so one company cannot be served
  another's rows. The multiplier the browser cache cannot be.
- [`sandbox/`](./src/lib/sandbox/README.md) — the sandbox login (Akash):
  every query renamed onto `sbx_*` table copies, refreshed nightly; real data
  never written. [rewrite](./src/lib/sandbox/rewrite.ts.md) ·
  [adapter](./src/lib/sandbox/adapter.ts.md) ·
  [router](./src/lib/sandbox/router.ts.md) ·
  [refresh](./src/lib/sandbox/refresh.ts.md) ·
  [tables](./src/lib/sandbox/tables.ts.md) ·
  [context](./src/lib/sandbox/context.ts.md) ·
  [headers](./src/lib/sandbox/headers.ts.md). Also
  [`api/sandbox`](./src/app/api/sandbox/route.ts.md),
  [`api/cron/sandbox-refresh`](./src/app/api/cron/sandbox-refresh/route.ts.md),
  [`sandbox-banner.tsx`](./src/components/layout/sandbox-banner.tsx.md),
  [`prisma/seed-sandbox-user.ts`](./prisma/seed-sandbox-user.ts.md).
- [`prisma.ts`](./src/lib/prisma.ts.md) — the client, pool limits, and why
  `migrate dev` does not work here.
- [`mailer.ts`](./src/lib/mailer.ts.md) — the one SMTP transport.
- [`audit.ts`](./src/lib/audit.ts.md) — the simple writer.
- [`audit/audit-logger.ts`](./src/lib/audit/audit-logger.ts.md) — the typed
  one. **Two writers exist; coverage is not complete.**
- [`alerts.ts`](./src/lib/alerts.ts.md)
- [`soft-delete.ts`](./src/lib/soft-delete.ts.md)
- [`download-file.ts`](./src/lib/download-file.ts.md) and
  [`download.ts`](./src/lib/download.ts.md) — **two functions with the same
  name.**
- [`export-utils.ts`](./src/lib/export-utils.ts.md) — CSV, and the BOM that
  makes Excel read it.
- [`utils.ts`](./src/lib/utils.ts.md) — `cn()`.

## Documentation site (/document) — [design README](./src/lib/document/README.md)

Password-protected, plain-language docs site. No database; content is typed TS
data, history and schema are committed JSON snapshots.

- Gate: [`session.ts`](./src/lib/document/session.ts.md) (token and password
  check, tested) · [`gate.ts`](./src/lib/document/gate.ts.md) ·
  [`api/document/login`](./src/app/api/document/login/route.ts.md) ·
  [`api/document/logout`](./src/app/api/document/logout/route.ts.md)
- History: [`history.ts`](./src/lib/document/history.ts.md) (grouping, tested) ·
  [`history-data.ts`](./src/lib/document/history-data.ts.md) ·
  [`module-timeline.ts`](./src/lib/document/module-timeline.ts.md) (per-module timeline, tested: [test](./src/lib/document/module-timeline.test.ts.md)) ·
  [`data/milestones.ts`](./src/lib/document/data/milestones.ts.md) ·
  [`api/document/commits/[sha]`](./src/app/api/document/commits/[sha]/route.ts.md) ·
  [`scripts/document/build-history.ts`](./scripts/document/build-history.ts.md)
- Schema: [`schema-parse.ts`](./src/lib/document/schema-parse.ts.md) ·
  [`scripts/document/build-schema.ts`](./scripts/document/build-schema.ts.md)
- Content: [`content/types.ts`](./src/lib/document/content/types.ts.md) ·
  [`content/index.ts`](./src/lib/document/content/index.ts.md) ·
  [`content/system.ts`](./src/lib/document/content/system.ts.md) ·
  [`content/glossary.ts`](./src/lib/document/content/glossary.ts.md) ·
  [`rich.ts`](./src/lib/document/rich.ts.md) · module pages:
  [masters](./src/lib/document/content/modules/masters.ts.md),
  [quotations](./src/lib/document/content/modules/quotations.ts.md),
  [tenders](./src/lib/document/content/modules/tenders.ts.md),
  [client-po](./src/lib/document/content/modules/client-po.ts.md),
  [po-acceptance](./src/lib/document/content/modules/po-acceptance.ts.md),
  [orders](./src/lib/document/content/modules/orders.ts.md),
  [order-tracking](./src/lib/document/content/modules/order-tracking.ts.md),
  [purchase](./src/lib/document/content/modules/purchase.ts.md),
  [inventory](./src/lib/document/content/modules/inventory.ts.md),
  [quality](./src/lib/document/content/modules/quality.ts.md),
  [mtc](./src/lib/document/content/modules/mtc.ts.md),
  [ncr](./src/lib/document/content/modules/ncr.ts.md),
  [lab](./src/lib/document/content/modules/lab.ts.md),
  [dispatch-finance](./src/lib/document/content/modules/dispatch-finance.ts.md),
  [reports](./src/lib/document/content/modules/reports.ts.md),
  [alerts](./src/lib/document/content/modules/alerts.ts.md),
  [admin-audit](./src/lib/document/content/modules/admin-audit.ts.md),
  [super-admin](./src/lib/document/content/modules/super-admin.ts.md),
  [sandbox](./src/lib/document/content/modules/sandbox.ts.md),
  [auth](./src/lib/document/content/modules/auth.ts.md),
  [pdfs](./src/lib/document/content/modules/pdfs.ts.md),
  [numbering](./src/lib/document/content/modules/numbering.ts.md)
- Module diagrams and change themes: [`content/design/index.ts`](./src/lib/document/content/design/index.ts.md) ·
  [`design.test.ts`](./src/lib/document/content/design/design.test.ts.md) · [masters](./src/lib/document/content/design/masters.ts.md),
  [quotations](./src/lib/document/content/design/quotations.ts.md),
  [tenders](./src/lib/document/content/design/tenders.ts.md),
  [client-po](./src/lib/document/content/design/client-po.ts.md),
  [po-acceptance](./src/lib/document/content/design/po-acceptance.ts.md),
  [orders](./src/lib/document/content/design/orders.ts.md),
  [order-tracking](./src/lib/document/content/design/order-tracking.ts.md),
  [purchase](./src/lib/document/content/design/purchase.ts.md),
  [inventory](./src/lib/document/content/design/inventory.ts.md),
  [quality](./src/lib/document/content/design/quality.ts.md),
  [mtc](./src/lib/document/content/design/mtc.ts.md),
  [ncr](./src/lib/document/content/design/ncr.ts.md),
  [lab](./src/lib/document/content/design/lab.ts.md),
  [dispatch-finance](./src/lib/document/content/design/dispatch-finance.ts.md),
  [reports](./src/lib/document/content/design/reports.ts.md),
  [alerts](./src/lib/document/content/design/alerts.ts.md),
  [admin-audit](./src/lib/document/content/design/admin-audit.ts.md),
  [super-admin](./src/lib/document/content/design/super-admin.ts.md),
  [auth](./src/lib/document/content/design/auth.ts.md),
  [sandbox](./src/lib/document/content/design/sandbox.ts.md),
  [pdfs](./src/lib/document/content/design/pdfs.ts.md),
  [numbering](./src/lib/document/content/design/numbering.ts.md)
- Pages: [`layout`](./src/app/document/layout.tsx.md) ·
  [`loading`](./src/app/document/loading.tsx.md) ·
  [`/document`](./src/app/document/page.tsx.md) ·
  [`/system`](./src/app/document/system/page.tsx.md) ·
  [`/system/deep`](./src/app/document/system/deep/page.tsx.md) ·
  [`/modules`](./src/app/document/modules/page.tsx.md) ·
  [`/modules/[slug]`](./src/app/document/modules/[slug]/page.tsx.md) ·
  [`/history`](./src/app/document/history/page.tsx.md) ·
  [`/glossary`](./src/app/document/glossary/page.tsx.md)
- Components: [`docs-shell`](./src/components/document/docs-shell.tsx.md) ·
  [`nav-links`](./src/components/document/nav-links.tsx.md) ·
  [`mobile-nav`](./src/components/document/mobile-nav.tsx.md) ·
  [`gate-screen`](./src/components/document/gate-screen.tsx.md) ·
  [`gate-form`](./src/components/document/gate-form.tsx.md) ·
  [`blocks`](./src/components/document/blocks.tsx.md) ·
  [`rich-text`](./src/components/document/rich-text.tsx.md) ·
  [`term`](./src/components/document/term.tsx.md) ·
  [`architecture-diagram`](./src/components/document/architecture-diagram.tsx.md) ·
  [`chain-diagram`](./src/components/document/chain-diagram.tsx.md) ·
  [`history-explorer`](./src/components/document/history-explorer.tsx.md) ·
  [`data-model-explorer`](./src/components/document/data-model-explorer.tsx.md) ·
  [`design-diagram`](./src/components/document/design-diagram.tsx.md) ·
  [`module-timeline`](./src/components/document/module-timeline.tsx.md) ·
  [`view-tabs`](./src/components/document/view-tabs.tsx.md)

---

## Things these docs flag as worth fixing

Recorded here so they are not lost in prose:

- **Company isolation is per-route.** `companyFilter` now fails closed, but
  each by-id route must still scope its lookup; an audit of all dynamic routes
  is in progress (see `docs/specs/platform-admin.md`, Phase 4).
- **Role enforcement is globally disabled** (`rbac.ts`,
  `access/module-access.ts`). Routes that read as gated are not.
- **Approval thresholds are unimplemented** — the config type exists, nothing
  calls it, and there is no Director or Purchase Manager role.
- **Two `downloadFile` functions** with different signatures and behaviour.
- **Two audit writers**, so the audit log is not complete coverage — zero
  `EMAIL_SENT` rows did not mean email had never run.
- **Two quotation PDF renderers** — HTML and react-pdf — which can diverge.
- **Min stock level does not exist**, so `STOCK_REPLENISHMENT` PRs are manual
  only.
- **The e-invoice payload is generated but never submitted**; no IRN is stored.
- **Some masters are edited but never read.** Unit Master was the first case
  found and is now wired via
  [`hooks/use-units.ts`](./src/hooks/use-units.ts.md). Still unwired:
  `CurrencyMaster` (4 rows; `/api/masters/currencies` exists but no screen
  calls it — the quotation forms hardcode `CURRENCY_OPTIONS`), `TaxMaster`
  (9 rows; the quotation forms hardcode `GST_RATES`), and
  `DimensionalStandardMaster` / `SizeMaster` schedules (the material-code
  screens hardcode `STANDARDS` and `SCHEDULES`). The material-code and
  lab-letter screens also hardcode an upper-case `UNITS` list that does not
  match Unit Master's mixed-case codes.
