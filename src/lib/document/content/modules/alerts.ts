import type { ModuleDoc } from "../types";

export const doc: ModuleDoc = {
  slug: "alerts",
  title: "Alerts",
  group: "Money and reporting",
  summary:
    "A to-do feed that flags work needing a person: material awaiting inspection, lab results overdue, deliveries due, failed inspections and orders just accepted.",
  purpose: [
    "Alerts make sure nothing waits silently. When material is sitting in the warehouse waiting for inspection, a lab has not replied, or a customer delivery date is close, the ERP raises an alert so somebody acts.",
    "Alerts are addressed to a department (stores, quality, sales, purchase), not to a named person, so whoever is on duty picks them up.",
    "The bell in the top bar shows unread alerts; the Alerts page lists them all with filters, and each alert can be marked read or dismissed.",
  ],
  whoUsesIt: "Stores, quality, sales and purchase staff checking what needs attention; management glancing at overall load.",
  screens: [
    { name: "Alerts", path: "/alerts", what: "Full list of alerts with status, severity and due date. Mark as read or dismiss." },
    { name: "Top bar bell", path: "(every screen)", what: "Count and the latest unread alerts, refreshed every 5 minutes." },
  ],
  flow: [
    {
      title: "Something happens in another module",
      plain: "Some events save an alert at the moment they happen. When a {{PO|client order}} acceptance is finalised, quality is told requirements are due and stores is told to prepare material. When an inspection fails, quality gets an alert. When stock is allotted against a sales order, stores is told to prepare it, and if stock is short, purchase gets a high-priority \"procurement required\" alert.",
      technical: "Saved through `createAlert()` in `src/lib/alerts.ts`, called from `po-acceptance/[id]/finalize`, `quality/inspections` and `sales-orders/[id]/allotment`.",
    },
    {
      title: "Other alerts are worked out when you look",
      plain: "Each time the alert list is opened, the ERP also scans for due-soon work: material preparation requests due within 3 days, stock still under inspection, lab letters waiting more than 5 days for results, and order lines due for delivery within 5 days that are not yet dispatched. These appear alongside the saved alerts.",
      technical: "`GET /api/alerts` builds these \"dynamic\" alerts on the fly from `WarehouseIntimation`, `InventoryStock`, `LabLetter` and `SalesOrderItem`, and merges them with persisted `Alert` rows.",
    },
    {
      title: "Act and clear",
      plain: "Open the related document, do the work, then mark the alert read or dismissed.",
      technical: "`POST /api/alerts` bulk-updates statuses (UNREAD, READ, DISMISSED) or creates a persisted alert.",
    },
  ],
  data: [
    { model: "Alert", plain: "A saved alert: type, title, message, severity (low to critical), status, which department it is for, an optional due date, and a loose pointer to the document it is about." },
  ],
  rules: [
    {
      plain: "An alert that fails to save never stops the business action that triggered it. A goods receipt still saves even if its notification could not be written.",
      technical: "`createAlert` catches and logs its own errors and returns void.",
    },
    {
      plain: "Alerts point back to their source document loosely, so an alert survives even if that document is later deleted.",
      technical: "`relatedModule` + `relatedId`, no foreign key.",
    },
    {
      plain: "Alert types: inspection due, lab testing pending, delivery deadline, material preparation, stock allotment, procurement required and failed inspection.",
    },
  ],
  connections: [
    { slug: "po-acceptance", how: "Finalising a PO acceptance raises alerts for quality and stores." },
    { slug: "quality", how: "A failed inspection raises a high-severity alert; stock under inspection appears as inspection-due." },
    { slug: "lab", how: "Lab letters with no result after 5 days show as lab testing pending." },
    { slug: "orders", how: "Order lines nearing their delivery date show as delivery deadlines." },
    { slug: "inventory", how: "Material preparation requests due soon show for stores; allotting stock to an order raises stock allotment or procurement required alerts." },
  ],
  gaps: [
    "No de-duplication: if the same event is saved twice, two alerts appear.",
    "Nothing sweeps overdue alerts automatically; overdue is worked out on screen from the due date.",
    "If saving an alert fails, it only shows in the server log, not on screen.",
  ],
  technical: [
    {
      heading: "Two kinds of alert",
      body: [
        "Persisted alerts are rows in `Alert`, written by `createAlert()`. Dynamic alerts are computed in `GET /api/alerts` from live tables every time and have synthetic ids like `mpr-<id>` or `del-<id>`; they are not stored.",
        "The top bar polls `/api/alerts?status=UNREAD&limit=10`; it polls every 5 minutes and each poll runs the dynamic scans, so the poll interval matters for database load.",
      ],
      files: ["src/lib/alerts.ts", "src/app/api/alerts/route.ts", "src/app/(dashboard)/alerts/page.tsx", "src/components/layout/topbar.tsx"],
    },
  ],
};
