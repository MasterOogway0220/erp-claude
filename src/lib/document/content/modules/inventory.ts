import type { ModuleDoc } from "../types";

export const doc: ModuleDoc = {
  slug: "inventory",
  title: "Inventory and Warehouse",
  group: "Buying and stock",
  summary:
    "What material the company physically holds, where it sits, what state it is in, and how it is received, set aside for orders, prepared and issued.",
  purpose: [
    "Stock in this trade is not anonymous. Every length of pipe belongs to a {{heat}}, a batch of steel with its own {{MTC|mill test certificate}}, and a client will only accept material whose heat can be traced to that certificate. So the inventory records stock heat by heat, rack by rack, and often pipe by pipe.",
    "Stock also has a quality state. Material that has just arrived cannot be sold until it has been inspected. The inventory therefore tracks each stock line through a fixed lifecycle: under inspection, then accepted, rejected or on hold, then reserved for an order, then dispatched.",
    "The warehouse side covers getting material ready for a specific order: a Warehouse Intimation (also called an MPR, material preparation request) tells the stores team what to pick and prepare, and a Stock Issue formally releases stock against an order.",
  ],
  whoUsesIt:
    "Stores and warehouse staff (receiving, preparing, issuing), the quality team (whose decisions change stock status), and sales and purchase staff who check availability.",
  screens: [
    { name: "Inventory (Stock View tab)", path: "/inventory", what: "Every stock line with filters for status, product, size, heat, warehouse, rack and vendor, plus a status summary. Stock can be added by hand or imported from a sheet." },
    { name: "GRN Register tab", path: "/inventory", what: "Goods receipt notes. A new GRN is created at `/inventory/grn/create` against a purchase order." },
    { name: "Stock Issues tab", path: "/inventory", what: "Formal issue of stock against a sales order, with authorisation. Created at `/inventory/stock-issue/create`; prints as an issue slip." },
    { name: "Warehouse Intimation tab", path: "/inventory", what: "Material preparation requests for an order, line by line: required versus prepared quantity, and inspection and testing status. Also reachable at `/warehouse/intimation`." },
    { name: "Stock detail", path: "/inventory/stock/[id]", what: "One stock line with its per-pipe detail (length, heat, make, MTC number)." },
    { name: "Heat lifecycle", path: "/inventory/heat-lifecycle", what: "Search a heat number and see where that material came from and where it went." },
  ],
  flow: [
    {
      title: "Material is received",
      plain:
        "When a vendor's material arrives, stores records a {{GRN|goods receipt note}} against the {{PO|purchase order}}: quantity received in metres and pieces, heat numbers, MTC numbers and dates, the vendor's challan (delivery note) number.",
      technical:
        "`POST /api/inventory/grn` creates `GoodsReceiptNote` and `GRNItem` rows and one `InventoryStock` row per item, all inside one transaction. The PO row is locked with `SELECT ... FOR UPDATE` so two receipts against the same PO are checked one after the other.",
    },
    {
      title: "New stock waits for inspection",
      plain:
        "Every new stock line starts as under inspection. It cannot be reserved or sold yet. This is true however it arrives: by GRN, typed in by hand, or imported from the stock sheet.",
      technical: "Status `UNDER_INSPECTION`. Manual add is `POST /api/inventory/stock` (up to 500 lines per request), sheet import is `POST /api/inventory/stock/import`; both go through `src/lib/inventory/stock-rows.ts` and `stock-write.ts`.",
    },
    {
      title: "Quality decides",
      plain:
        "The quality team inspects the material. A pass followed by a {{QC}} release makes it accepted. A failure makes it rejected and opens an {{NCR}} automatically. A hold keeps it aside.",
      technical: "Inspection FAIL or HOLD changes stock immediately; PASS leaves it `UNDER_INSPECTION` until a `QCRelease` moves it to `ACCEPTED`. See the Quality module.",
    },
    {
      title: "Stock is reserved for an order",
      plain:
        "Accepted stock is allotted to a sales order. The reserved quantity is taken off what is free. If someone picks newer stock while older heats of the same size are still available, the system warns them (oldest first), but does not stop them.",
      technical:
        "`POST /api/sales-orders/[id]/reserve` creates a `StockReservation` and decrements `quantityMtr`; when nothing is left the row becomes `RESERVED`. The FIFO check in `validateFIFOReservation` (sorted by MTC date) returns warnings only.",
    },
    {
      title: "The warehouse prepares the order",
      plain:
        "A warehouse intimation lists what to pick for the order. Stores record, line by line, how much has been prepared and the actual pipes (length, pieces, heat, MTC). Each line also shows whether inspection and testing are still pending or not needed at all.",
      technical:
        "`WarehouseIntimation` -> `WarehouseIntimationItem` -> `WarehouseItemDetail`. Status `PENDING -> IN_PROGRESS -> MATERIAL_READY -> DISPATCHED`. Inspection and testing statuses come from `deriveWarehouseStatuses` in `src/lib/quality/qap.ts`.",
    },
    {
      title: "Ready material is offered for inspection",
      plain:
        "Once material is ready, the intimation can be turned into an inspection offer to the client's {{TPI}} agency in one step.",
      technical: "`POST /api/warehouse/intimation/[id]/generate-inspection-offer`.",
    },
    {
      title: "Stock is issued",
      plain:
        "A stock issue formally releases accepted stock against a sales order. It is drafted, sent for authorisation, then authorised or rejected. Authorising it marks the stock as gone, and it prints as an issue slip.",
      technical:
        "StockIssueStatus `DRAFT -> PENDING_AUTHORIZATION -> AUTHORIZED | REJECTED`. On authorise, each stock row is locked and rechecked as `ACCEPTED` before it is set `DISPATCHED`, so two issues cannot take the same stock.",
    },
    {
      title: "Stock leaves on dispatch",
      plain:
        "The dispatch note in the Dispatch module is the last point stock moves: reserved stock becomes dispatched, and any part left over goes back to accepted for future orders.",
    },
  ],
  data: [
    { model: "InventoryStock", plain: "One stock line: product, size, specification, heat, quantity in metres and pieces, warehouse, rack and bay, MTC details and lifecycle status." },
    { model: "PipeMaterialDetail", plain: "Individual pipes in a stock line: length, heat, make, MTC number, bundle. Pipe ships in random lengths, so this is how a length tally is produced." },
    { model: "GoodsReceiptNote", plain: "A receipt against a purchase order, with its lines (`GRNItem`) carrying heat and MTC details." },
    { model: "StockReservation", plain: "Stock set aside for a sales order line, with status reserved, released or dispatched." },
    { model: "WarehouseIntimation", plain: "The material preparation request for an order, its lines and the prepared pipe details." },
    { model: "StockIssue", plain: "A formal issue of stock against a sales order, with its items and authorisation." },
    { model: "WarehouseMaster", plain: "Warehouses and their storage locations (`WarehouseLocation`), used for rack and bay." },
  ],
  rules: [
    {
      plain: "Stock follows one lifecycle and no stage is skipped: under inspection, then accepted, rejected or on hold, then reserved, then dispatched.",
      technical: "`StockStatus`: `UNDER_INSPECTION`, `ACCEPTED`, `REJECTED`, `HOLD`, `RESERVED`, `DISPATCHED`.",
    },
    { plain: "Only accepted stock can be reserved or issued." },
    {
      plain: "The same heat on two different racks is two stock lines. Adding a line that already exists (same heat, MTC, size and rack) is refused, and the whole batch is rejected so nothing is half-imported.",
      technical: "`existingStockKeys` plus an in-request `seen` set; 409 with the duplicate lines listed.",
    },
    { plain: "Reserving newer stock while older stock of the same product and size is free produces a first-in-first-out warning, not a block." },
    { plain: "Receiving more than 10 percent over the purchase order quantity is detected, but only written to the server log." },
    { plain: "Stock is kept per company: each line belongs to the active company of the user who created it." },
  ],
  connections: [
    { slug: "purchase", how: "GRNs are recorded against purchase orders and mark them partly or fully received." },
    { slug: "quality", how: "Inspection and QC release decide whether stock becomes accepted, rejected or held." },
    { slug: "orders", how: "Sales orders reserve accepted stock; a shortfall raises a purchase requisition." },
    { slug: "dispatch-finance", how: "Packing lists pick reserved stock and the dispatch note moves it out." },
    { slug: "mtc", how: "Each stock line carries the heat and MTC number that link it to its certificate." },
  ],
  gaps: [
    "The rule that an MTC must be attached at GRN exists in code (`validateMandatoryAttachments`) but no route calls it, so MTC number and file are optional on a GRN today.",
    "An excess receipt beyond 10 percent is only logged on the server; the user is not warned.",
    "The oldest-first check used when reserving looks at stock across all companies, not just the active one.",
    "No minimum stock level is stored, so there is no automatic low-stock alert or replenishment suggestion.",
  ],
  technical: [
    {
      heading: "Receiving and stock entry",
      body: [
        "GRN creation runs in one `$transaction`: lock PO, check excess, create GRN and items, create stock rows as `UNDER_INSPECTION`, then set PO to `PARTIALLY_RECEIVED` or `FULLY_RECEIVED`.",
        "Manual and sheet entry share `normalizeStockRow` and `createStockRows`; validation errors for every line are returned together, and nothing is written if any line is bad.",
      ],
      files: [
        "src/app/api/inventory/grn/route.ts",
        "src/app/api/inventory/stock/route.ts",
        "src/app/api/inventory/stock/import/route.ts",
        "src/lib/inventory/stock-rows.ts",
        "src/lib/inventory/stock-write.ts",
      ],
    },
    {
      heading: "Reservation, preparation and issue",
      body: [
        "Reservation lives under the sales order API, not inventory. It decrements quantity and only flips the row to `RESERVED` when nothing is left on it.",
        "Stock issue authorisation locks each stock row with `FOR UPDATE` and rechecks status before dispatching, closing a race where two issues could take the same stock.",
        "The inventory page is one screen with four tabs; Warehouse Intimation is a shared component also served at `/warehouse/intimation`.",
      ],
      files: [
        "src/app/api/sales-orders/[id]/reserve/route.ts",
        "src/app/api/inventory/stock-issue/[id]/route.ts",
        "src/app/api/warehouse/intimation/route.ts",
        "src/app/api/warehouse/intimation/[id]/generate-inspection-offer/route.ts",
        "src/lib/validators/business-rules.ts",
        "src/app/(dashboard)/inventory/page.tsx",
      ],
    },
  ],
};
