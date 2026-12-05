import type { ModuleDoc } from "../types";

export const doc: ModuleDoc = {
  slug: "reports",
  title: "Dashboard and Reports",
  group: "Money and reporting",
  summary:
    "The home dashboard and a set of read-only reports that pull numbers from every other module, including the client status report customers receive.",
  purpose: [
    "The dashboard is the first screen after login. It answers \"how is the business doing today\" without opening each module: open order value, active quotations, purchase orders, money still to be collected, stock under inspection, dispatches today and open quality problems.",
    "Reports turn the day-to-day records into management views: how sales and quotations are converting, which customers owe money and for how long, how old the stock in the warehouse is, which vendors deliver on time, and where quality problems ({{NCR|NCRs}}) come from.",
    "The client status report is the one a customer actually sees. It answers \"where is my order\" across seven stages, from receiving their {{PO}} to clearing dispatch, and can be downloaded as a {{PDF}}, exported to Excel or emailed straight to the client.",
    "Nothing in this module creates or changes data. Every figure is calculated fresh when the screen is opened, so two runs a few minutes apart can differ if someone saved a document in between.",
  ],
  whoUsesIt:
    "Management for the dashboard and review reports, sales for quotation analysis, customer ageing and client status reports, purchase for vendor performance, stores and quality for inventory ageing and NCR analysis. Everyone sees the same dashboard; it is not tailored by role.",
  screens: [
    { name: "Dashboard", path: "/", what: "Headline cards (open SO value, active quotations, purchase orders, outstanding receivables, orders, inventory items, under inspection, on-time delivery, today's dispatches, open NCRs, accepted stock) that link into the module they summarise." },
    { name: "Reports index", path: "/reports", what: "Cards grouped into Sales and Marketing, Inventory and Supply Chain, Quality, and Management, each opening one report." },
    { name: "Sales Dashboard", path: "/reports/sales", what: "Sales figures over time." },
    { name: "Quotation Analysis", path: "/reports/quotation-analysis", what: "How many quotations were raised, won and lost, and their value." },
    { name: "Customer Ageing", path: "/reports/customer-ageing", what: "Unpaid invoice amounts per customer, bucketed by how long they have been outstanding." },
    { name: "Inventory Dashboard", path: "/reports/inventory", what: "What is in stock and in which status." },
    { name: "Inventory Ageing", path: "/reports/inventory-ageing", what: "How long stock has been sitting in the warehouse." },
    { name: "Vendor Performance", path: "/reports/vendor-performance", what: "On-time delivery percentage, a quality score from inspection failures and returns, and annual spend per vendor." },
    { name: "On-Time Delivery", path: "/reports/on-time-delivery", what: "Whether customer orders went out by their promised dates." },
    { name: "NCR Analysis", path: "/reports/ncr-analysis", what: "Quality non-conformances grouped so recurring causes stand out." },
    { name: "Management Review", path: "/reports/management-review", what: "A combined summary for management meetings; the dashboard cards read from the same endpoint." },
    { name: "Buyer Performance", path: "/reports/buyer-performance", what: "Performance by buyer contact. Reachable by URL; it is not one of the cards on the reports index." },
    { name: "Client Status Report", path: "/reports/client-status", what: "Pick an order, see its progress through seven stages, then download as PDF, export to Excel, or email to the client. This is the only report listed directly in the sidebar." },
  ],
  flow: [
    {
      title: "Open the dashboard",
      plain: "After login the dashboard loads its numbers. Each card is a link into the module behind it, so a number that looks wrong can be checked at the source.",
      technical: "Client component using `useApiQuery` against `/api/reports/management-review`; cached by TanStack Query so Back renders from memory.",
    },
    {
      title: "Pick a report",
      plain: "From Reports, choose the area you care about. Most reports have date or customer filters and a table that can be exported.",
    },
    {
      title: "Send a client their order status",
      plain: "On Client Status Report, choose the sales order. The screen shows the seven stages: PO Received, PO Acceptance, Material Preparation, Inspection, Lab Testing, Documentation and Dispatch Clearance. Download it, export it, or email it as a PDF attachment.",
      technical: "Three separate routes under `/api/reports/client-status/[salesOrderId]/`: `pdf`, `excel`, `email`. The PDF is rendered in-process with `@react-pdf/renderer` (`client-status-report-pdf.tsx`) and attached by `mailer()`.",
    },
  ],
  data: [
    { model: "(none of its own)", plain: "Reports store nothing. They read from quotations, sales orders, purchase orders, stock, inspections, NCRs, invoices and payments at the moment you open them." },
  ],
  rules: [
    {
      plain: "Every figure is scoped to your own company. The platform operator sees a customer's figures only after opening that customer's workspace.",
      technical: "Each route spreads `companyFilter(companyId)`. Since 5 December 2026 that filter fails closed: with no active company it matches nothing (it used to return `{}`, which meant every company's rows).",
    },
    {
      plain: "The client status report exists in three forms (screen and PDF, Excel, email). A change to what it says has to be made in all three.",
    },
    {
      plain: "Some stage statuses on the client status report are worked out from related documents rather than stored as a field, so they are a close approximation of reality.",
      technical: "The source comments in the client-status routes say which stages are derived.",
    },
  ],
  connections: [
    { slug: "order-tracking", how: "Order Tracking uses the same seven-stage model as the client status report." },
    { slug: "dispatch-finance", how: "Customer ageing and outstanding receivables come from invoices and payment receipts." },
    { slug: "purchase", how: "Vendor performance reads purchase orders, goods receipts and inspection results." },
    { slug: "ncr", how: "NCR analysis summarises the NCR register." },
    { slug: "pdfs", how: "The client status report PDF is produced by the shared PDF layer." },
  ],
  gaps: [
    "Reports are calculated live, with no stored snapshots, so they are the screens most likely to be slow when data grows.",
    "The dashboard is the same for every role, consistent with role-based access being switched off.",
    "Invoice values are added up as if every invoice were in rupees.",
  ],
  technical: [
    {
      heading: "Where the code lives",
      body: [
        "Pages are client components under `src/app/(dashboard)/reports/`, one folder per report. Each calls a matching route under `src/app/api/reports/`.",
        "Reports aggregate across modules in one request; any new report should check its queries for N+1 patterns and missing indexes.",
      ],
      files: [
        "src/app/(dashboard)/page.tsx",
        "src/app/(dashboard)/reports/page.tsx",
        "src/app/api/reports/management-review/route.ts",
        "src/app/api/reports/client-status/[salesOrderId]/pdf/route.tsx",
        "src/lib/pdf/client-status-report-pdf.tsx",
      ],
    },
  ],
};
