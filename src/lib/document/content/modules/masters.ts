import type { ModuleDoc } from "../types";

export const doc: ModuleDoc = {
  slug: "masters",
  title: "Masters (reference data)",
  group: "Foundation",
  summary:
    "The lists every other screen picks from: customers, vendors, products, sizes, employees, warehouses, terms and the smaller lookup tables.",
  purpose: [
    "Before anyone can write a quotation or a purchase order, the system needs to know who the customers and vendors are, what products exist, which sizes they come in, and which standard terms the company offers. These lists are called masters. They are typed once and then picked from dropdowns everywhere else, so a customer's name, GST number and address are spelled the same way on every document.",
    "The largest master is the product catalogue: about 3,557 combinations of product, material and category (for example a {{seamless}} carbon steel pipe to a given {{ASTM}} grade), plus 344 pipe sizes described by {{NB}} and {{SCH}}. These were loaded in bulk from the client's own Excel sheets rather than typed through the screens.",
    "Masters are never truly deleted. A deleted customer or product is only hidden from new dropdowns, because old quotations and invoices still point at it and must keep printing correctly.",
  ],
  whoUsesIt:
    "Admin and back-office staff maintain the lists. Sales, purchase, stores and quality staff mostly just pick from them while filling in other documents.",
  screens: [
    { name: "Company", path: "/masters/company", what: "The company's own letterhead details: name, addresses, GST number and logos used on printed documents." },
    { name: "Employees", path: "/masters/employees", what: "Staff records, linked to login users, with department and the modules they were granted." },
    { name: "Customer / Vendor", path: "/masters/customers", what: "Customers with their contacts, ship-to and bill-to sites, tags and customer-specific default terms. Vendors have their own screen at `/masters/vendors`." },
    { name: "Warehouses", path: "/masters/warehouses", what: "Warehouses, their addresses and the rack or bin locations inside them." },
    { name: "Products", path: "/masters/products", what: "The catalogue, in tabs: Pipes, Sizes, Lengths, Units and Additional Specs." },
    { name: "Item / Material Codes", path: "/masters/material-codes", what: "Two tabs: our material codes used on standard quotations, and the customer's own item IDs used on non-standard quotations." },
    { name: "Testing Types", path: "/masters/testing", what: "The list of tests (for example hydro test or {{NDT}}) that can be asked for on an order." },
    { name: "TPI Agencies", path: "/masters/inspection-agencies", what: "Third-party inspection agencies that clients nominate to witness inspection ({{TPI}})." },
    { name: "Terms & Conditions", path: "/masters/terms-conditions", what: "Standard terms text used on documents." },
    { name: "Offer Terms", path: "/masters/offer-terms", what: "The default commercial term rows (Price, Delivery, Payment, Validity and so on) a new quotation starts with." },
    { name: "Buyer Contact", path: "/masters/buyers", what: "Named buyers at customer companies, used as the addressee on quotations." },
    { name: "Departments", path: "/masters/departments", what: "Internal departments for employee records." },
    { name: "Industry Segments", path: "/masters/industry-segments", what: "The list of industries a customer can be tagged with on the customer form." },
  ],
  flow: [
    {
      title: "Set up the company",
      plain: "An admin fills in the company's own details once. These become the letterhead on every printed document.",
      technical: "Stored in `CompanyMaster`. PDF templates receive this as a `CompanyInfo` block from the calling route rather than importing it, because several companies share one {{database}}.",
    },
    {
      title: "Load the product catalogue",
      plain: "The product list and pipe sizes come from the client's Excel files and are loaded by a developer script, not typed in by hand.",
      technical: "`scripts/seed-new-masters.ts` wipes and reloads `ProductSpecMaster` and `SizeMaster`, keeping rows a user hand-entered (those carrying a size, specification, grade or length). The sheets are sectioned column pools, not row-per-product tables; `src/lib/masters/spec-import.ts` reads them.",
    },
    {
      title: "Add customers and their sites",
      plain: "Each customer is entered with GST number, contacts and one or more delivery sites. The site chosen later decides whether tax is split into CGST and SGST or charged as IGST.",
      technical: "`CustomerMaster`, `CustomerContact`, `CustomerDispatchAddress`. A dispatch address can also be the bill-to party on a client PO via `billingAddressId`.",
    },
    {
      title: "Add vendors",
      plain: "Suppliers the company buys from are entered so purchase requests and purchase orders can be sent to them.",
      technical: "`VendorMaster` has no `code` field, a recurring wrong assumption in past changes.",
    },
    {
      title: "Correct or extend the catalogue",
      plain: "Staff can add a missing product, size or additional specification through the Products screen when a quotation needs one.",
      technical: "After any product or additional-spec change the client must call `invalidateProductCache()`, or quotation dropdowns keep showing the old list until a full page reload.",
    },
    {
      title: "Pick masters everywhere else",
      plain: "From here on, quotations, orders, purchase and dispatch screens pick these records from dropdowns instead of retyping them.",
    },
  ],
  data: [
    { model: "ProductSpecMaster", plain: "The catalogue: product, material and category combinations. Shared by every company, because the steel is the same whoever sells it." },
    { model: "SizeMaster", plain: "Pipe sizes ({{NB}}, {{OD}}, {{SCH}}, {{WT}}). Fitting and flange sizes are fixed lists built into the code instead." },
    { model: "CustomerMaster", plain: "Customers, with GST number, addresses, tags and default terms." },
    { model: "CustomerDispatchAddress", plain: "A customer's ship-to and bill-to sites." },
    { model: "VendorMaster", plain: "Suppliers." },
    { model: "EmployeeMaster", plain: "Staff records, including which modules each person was granted." },
    { model: "OfferTermTemplate", plain: "Default quotation term rows." },
    { model: "ClientItemMaster", plain: "Customer's own item IDs from non-standard quotations, saved automatically on every save." },
  ],
  rules: [
    {
      plain: "Nothing is hard-deleted. Deleting a master hides it from new choices, so old documents still show the right name.",
      technical: "`DELETE` sets `deletedAt` via `softDeleteData()`; reads must spread `notDeleted`. Nothing enforces that, so a query missing it shows deleted rows. Exceptions that hard-delete: material codes and customer item IDs.",
    },
    {
      plain: "Customers, vendors, employees, warehouses, buyers and terms belong to one company. The product catalogue, sizes, units and testing types are shared by all companies on purpose.",
      technical: "Company-scoped routes use `companyFilter(companyId)`. Catalogue routes are deliberately unscoped and carry a comment saying so; adding a filter to them looks like a fix but empties dropdowns for users in other companies.",
    },
    {
      plain: "Some masters cannot be deleted while documents still use them.",
      technical: "Several DELETE handlers check for references first; uniqueness clashes (Prisma P2002) are turned into a readable message.",
    },
    {
      plain: "A catalogue reload from Excel replaces bulk-loaded rows. Small edits made on screen to bulk rows do not survive a reload.",
    },
  ],
  connections: [
    { slug: "quotations", how: "Quotation lines pick product, material, size and terms from here." },
    { slug: "client-po", how: "Customer sites chosen on the client PO decide the GST split and the delivery address." },
    { slug: "purchase", how: "Vendors and products feed requisitions, RFQs and purchase orders." },
    { slug: "inventory", how: "Warehouses and their locations are where stock is recorded." },
    { slug: "quality", how: "Testing types and TPI agencies feed order processing and inspection." },
  ],
  gaps: [
    "Employee module grants are still collected but currently have no effect: every signed-in user sees every module. This was an owner decision.",
    "Soft delete relies on every query remembering to exclude deleted rows; nothing enforces it centrally.",
  ],
  technical: [
    {
      heading: "Scoping: company data versus the shared catalogue",
      body: [
        "This is the one thing to understand before touching a masters route. Company-owned masters (customers, vendors, employees, warehouses, buyers, dispatch addresses, terms) are filtered by the caller's company. The catalogue (products, sizes, additional specs, dimensional standards, material codes, units, testing types) is deliberately global.",
        "The products list endpoint must return all 3,557 rows in one go: the dropdown asks for up to 20,000 and checks the returned total.",
      ],
      files: ["src/app/api/masters/products/route.ts", "src/lib/rbac.ts", "src/lib/soft-delete.ts"],
    },
    {
      heading: "Loading the catalogue from Excel",
      body: [
        "The client's master spreadsheets are laid out as sectioned column pools, not as one product per row. Reading them row by row silently corrupts the master, which is why the import logic lives in its own tested helper.",
      ],
      files: ["scripts/seed-new-masters.ts", "src/lib/masters/spec-import.ts", "src/lib/masters/product-names.ts", "src/lib/fitting-flange-sizes.ts"],
    },
    {
      heading: "Screens",
      body: [
        "Most master screens share one shape: a `DataTable` list, a create or edit dialog, and soft delete. Products is the exception, a tabbed page for all catalogue facets.",
        "Employee `moduleAccess` is a JSON array stored in a text column; it must be read with `parseModuleAccess`.",
      ],
      files: ["src/app/(dashboard)/masters/products/page.tsx", "src/components/shared/product-material-select.tsx", "src/lib/access/module-access.ts"],
    },
  ],
};
