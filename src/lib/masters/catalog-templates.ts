/**
 * The fixed Excel templates for a company's own catalog masters: which
 * columns, in which order, and what each must contain. No spreadsheet library
 * here, so the master pages can import it without shipping one to the
 * browser; parsing lives in ./catalog-import.ts.
 */

export const CATALOG_KINDS = ["products", "sizes", "lengths", "dimensional-standards", "additional-specs", "units", "tax"] as const;
export type CatalogKind = (typeof CATALOG_KINDS)[number];

export function isCatalogKind(v: unknown): v is CatalogKind {
  return typeof v === "string" && (CATALOG_KINDS as readonly string[]).includes(v);
}

export type ColType = "text" | "number" | "percent" | "date" | { oneOf: readonly string[] };

export interface Column {
  header: string;
  key: string;
  required?: boolean;
  type?: ColType;
  /** Shown on the template's Instructions sheet. */
  example: string;
}

const PRODUCT_CATEGORIES = ["PIPES", "FITTINGS", "FLANGES", "VALVES", "NUT_BOLT", "GASKETS", "PLATES"] as const;
const PIPE_TYPES = ["CS_AS", "SS_DS"] as const;

export const TEMPLATES: Record<CatalogKind, { label: string; sheet: string; columns: Column[] }> = {
  products: {
    label: "Products",
    sheet: "Products",
    columns: [
      { header: "Product", key: "product", required: true, example: "C.S. SEAMLESS PIPE" },
      { header: "Category", key: "category", type: { oneOf: PRODUCT_CATEGORIES }, example: "PIPES" },
      { header: "Specification", key: "specification", example: "ASTM A106" },
      { header: "Grade", key: "grade", example: "GR. B" },
      { header: "Material", key: "material", example: "CARBON STEEL" },
      { header: "Additional Spec", key: "additionalSpec", example: "NACE MR0175" },
      { header: "Ends", key: "ends", example: "BE" },
      { header: "Size", key: "size", example: "2\" X SCH 40" },
      { header: "Length", key: "length", example: "6 MTR" },
    ],
  },
  sizes: {
    label: "Pipe sizes",
    sheet: "Sizes",
    columns: [
      { header: "Size", key: "sizeLabel", required: true, example: "2\" X SCH 40" },
      { header: "OD (mm)", key: "od", required: true, type: "number", example: "60.3" },
      { header: "WT (mm)", key: "wt", required: true, type: "number", example: "3.91" },
      { header: "Weight (kg/m)", key: "weight", required: true, type: "number", example: "5.44" },
      { header: "Pipe Type", key: "pipeType", required: true, type: { oneOf: PIPE_TYPES }, example: "CS_AS" },
      { header: "NPS", key: "nps", type: "number", example: "2" },
      { header: "Schedule", key: "schedule", example: "SCH 40" },
    ],
  },
  lengths: {
    label: "Lengths",
    sheet: "Lengths",
    columns: [{ header: "Length", key: "label", required: true, example: "6 MTR" }],
  },
  "dimensional-standards": {
    label: "Dimensional standards",
    sheet: "Dimensional Standards",
    columns: [
      { header: "Name", key: "name", required: true, example: "ASME B36.10" },
      { header: "Code", key: "code", required: true, example: "B36.10" },
    ],
  },
  "additional-specs": {
    label: "Additional specs",
    sheet: "Additional Specs",
    columns: [
      { header: "Product", key: "product", example: "ALL" },
      { header: "Spec Name", key: "specName", required: true, example: "NACE MR0175" },
    ],
  },
  units: {
    label: "Units",
    sheet: "Units",
    columns: [
      { header: "Code", key: "code", required: true, example: "NOS" },
      { header: "Name", key: "name", required: true, example: "Numbers" },
    ],
  },
  tax: {
    label: "Tax rates",
    sheet: "Tax Rates",
    columns: [
      { header: "Name", key: "name", required: true, example: "GST 18%" },
      { header: "Percentage", key: "percentage", required: true, type: "percent", example: "18" },
      { header: "Code", key: "code", example: "GST18" },
      { header: "Tax Type", key: "taxType", example: "GST" },
      { header: "HSN Code", key: "hsnCode", example: "7304" },
      { header: "Effective From", key: "effectiveFrom", type: "date", example: "2026-04-01" },
      { header: "Effective To", key: "effectiveTo", type: "date", example: "" },
    ],
  },
};

