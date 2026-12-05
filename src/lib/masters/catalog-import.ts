import * as XLSX from "xlsx";

/**
 * Excel upload for a company's own catalog masters.
 *
 * Every catalog has one fixed template: a header row with exactly these
 * column names, in this order, then one record per row. An upload whose header
 * row does not match is refused as a whole, so a file in some other layout can
 * never be half-read into the wrong columns. Rows are validated before
 * anything is saved; any invalid row refuses the whole file, listing every
 * problem with its row number, so the user fixes the sheet and uploads again.
 *
 * Pure (no database): parsing and validation only. The API route
 * (src/app/api/masters/catalog-import/[kind]/route.ts) checks duplicates and
 * saves.
 */

import { TEMPLATES, type CatalogKind, type Column } from "./catalog-templates";
export { CATALOG_KINDS, TEMPLATES, isCatalogKind, type CatalogKind } from "./catalog-templates";

/** Largest upload accepted, in bytes and in data rows. */
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
export const MAX_IMPORT_ROWS = 5000;

export type ImportValue = string | number | Date | null;
export type ImportRow = Record<string, ImportValue>;

export interface RowProblem {
  /** Spreadsheet row number as the user sees it (header is row 1). */
  row: number;
  message: string;
}

export type ParseResult =
  | { ok: true; rows: { row: number; data: ImportRow }[] }
  | { ok: false; problems: RowProblem[] };

const norm = (v: unknown) => String(v ?? "").trim().replace(/\s+/g, " ").toLowerCase();

/**
 * The template file the user downloads: the data sheet holds only the header
 * row; examples sit on the Instructions sheet, so an example can never be
 * imported by mistake (or a real row mistaken for one).
 */
export function templateWorkbook(kind: CatalogKind): Buffer {
  const t = TEMPLATES[kind];
  const sheet = XLSX.utils.aoa_to_sheet([t.columns.map((c) => c.header)]);
  sheet["!cols"] = t.columns.map((c) => ({ wch: Math.max(c.header.length, c.example.length, 12) + 2 }));
  const notes = XLSX.utils.aoa_to_sheet([
    ["How to fill this template"],
    [`Fill the "${t.sheet}" sheet: keep its first row exactly as it is, one record per row below it.`],
    ["Do not rename, reorder or add columns."],
    ["Required columns: " + t.columns.filter((c) => c.required).map((c) => c.header).join(", ")],
    ...t.columns
      .filter((c) => typeof c.type === "object")
      .map((c) => [`${c.header} must be one of: ${(c.type as { oneOf: readonly string[] }).oneOf.join(", ")}`]),
    ["Rows already in your list are skipped, not duplicated."],
    [],
    ["Example row"],
    t.columns.map((c) => c.header),
    t.columns.map((c) => c.example),
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, t.sheet.slice(0, 31));
  XLSX.utils.book_append_sheet(wb, notes, "Instructions");
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

function cell(raw: unknown, col: Column): { value: ImportValue } | { error: string } {
  const text = raw instanceof Date ? "" : String(raw ?? "").trim();
  const empty = raw == null || (!(raw instanceof Date) && text === "");
  if (empty) return col.required ? { error: `${col.header} is required` } : { value: null };

  const type = col.type ?? "text";
  if (type === "text") return { value: text.replace(/\s+/g, " ") };
  if (type === "number" || type === "percent") {
    const n = typeof raw === "number" ? raw : Number(text.replace(/,/g, "").replace(/%$/, ""));
    if (!Number.isFinite(n) || n < 0) return { error: `${col.header} must be a number` };
    if (type === "percent" && n > 100) return { error: `${col.header} must be between 0 and 100` };
    return { value: n };
  }
  if (type === "date") {
    const d = raw instanceof Date ? raw : new Date(text);
    if (Number.isNaN(d.getTime())) return { error: `${col.header} must be a date (YYYY-MM-DD)` };
    return { value: d };
  }
  const upper = text.toUpperCase().replace(/\s+/g, "_");
  if (!type.oneOf.includes(upper)) return { error: `${col.header} must be one of ${type.oneOf.join(", ")}` };
  return { value: upper };
}

/**
 * Reads an uploaded workbook (first sheet) against the template for `kind`.
 * Blank rows are ignored.
 */
export function parseCatalogWorkbook(kind: CatalogKind, file: Buffer): ParseResult {
  const t = TEMPLATES[kind];
  let grid: unknown[][];
  try {
    const wb = XLSX.read(file, { type: "buffer", cellDates: true });
    const first = wb.Sheets[wb.SheetNames[0]];
    if (!first) return { ok: false, problems: [{ row: 1, message: "The file has no sheets." }] };
    grid = XLSX.utils.sheet_to_json<unknown[]>(first, { header: 1, defval: "", blankrows: false, raw: true });
  } catch {
    return { ok: false, problems: [{ row: 1, message: "This is not an Excel file that can be read. Use the template." }] };
  }

  const header = (grid[0] ?? []).map(norm);
  while (header.length && header[header.length - 1] === "") header.pop();
  const expected = t.columns.map((c) => norm(c.header));
  if (header.length !== expected.length || header.some((h, i) => h !== expected[i])) {
    return {
      ok: false,
      problems: [
        {
          row: 1,
          message: `The first row must be exactly: ${t.columns.map((c) => c.header).join(" | ")}. Download the template and keep its first row.`,
        },
      ],
    };
  }

  const body = grid.slice(1);
  const rows: { row: number; data: ImportRow }[] = [];
  const problems: RowProblem[] = [];
  body.forEach((r, i) => {
    const rowNo = i + 2;
    const values = t.columns.map((_, c) => (r ?? [])[c]);
    if (values.every((v) => v == null || (!(v instanceof Date) && String(v).trim() === ""))) return;
    const data: ImportRow = {};
    const errs: string[] = [];
    t.columns.forEach((col, c) => {
      const out = cell(values[c], col);
      if ("error" in out) errs.push(out.error);
      else data[col.key] = out.value;
    });
    if (errs.length) problems.push({ row: rowNo, message: errs.join("; ") });
    else rows.push({ row: rowNo, data });
  });

  if (rows.length + problems.length > MAX_IMPORT_ROWS) {
    return { ok: false, problems: [{ row: 1, message: `At most ${MAX_IMPORT_ROWS} rows per upload. Split the file.` }] };
  }
  if (problems.length) return { ok: false, problems: problems.slice(0, 200) };
  if (rows.length === 0) return { ok: false, problems: [{ row: 2, message: "The file has no data rows." }] };
  return { ok: true, rows };
}

/**
 * The fields that make two rows "the same record" for each catalog, used to
 * skip rows already in the company's list and repeats within the file.
 */
export const IDENTITY: Record<CatalogKind, string[]> = {
  products: ["product", "category", "specification", "grade", "material", "additionalSpec", "ends", "size", "length"],
  sizes: ["sizeLabel", "pipeType"],
  lengths: ["label"],
  "dimensional-standards": ["code"],
  "additional-specs": ["product", "specName"],
  units: ["code"],
  tax: ["name", "percentage"],
};

export function identityKey(kind: CatalogKind, data: ImportRow): string {
  return IDENTITY[kind]
    .map((k) => {
      const v = data[k];
      return v == null ? "" : v instanceof Date ? v.toISOString() : String(v).trim().toLowerCase();
    })
    .join("\u0001");
}
