import { describe, it, expect } from "vitest";
import * as XLSX from "xlsx";
import { parseCatalogWorkbook, templateWorkbook, identityKey, TEMPLATES } from "./catalog-import";

function book(rows: unknown[][]): Buffer {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), "S");
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}
const headers = (k: keyof typeof TEMPLATES) => TEMPLATES[k].columns.map((c) => c.header);

describe("parseCatalogWorkbook", () => {
  it("reads its own template back (header only, examples on another sheet)", () => {
    const r = parseCatalogWorkbook("units", templateWorkbook("units"));
    expect(r).toEqual({ ok: false, problems: [{ row: 2, message: "The file has no data rows." }] });
  });

  it("imports valid rows and normalises spacing and enum case", () => {
    const r = parseCatalogWorkbook("sizes", book([headers("sizes"), ['3"  X SCH 80', 88.9, "7.62", 15.27, "cs as", 3, "SCH 80"], []]));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.rows[0].data).toMatchObject({ sizeLabel: '3" X SCH 80', od: 88.9, wt: 7.62, pipeType: "CS_AS" });
  });

  it("refuses a file whose header row differs from the template", () => {
    const r = parseCatalogWorkbook("units", book([["Name", "Code"], ["Numbers", "NOS"]]));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.problems[0].row).toBe(1);
  });

  it("refuses the whole file and lists every bad row", () => {
    const r = parseCatalogWorkbook("tax", book([headers("tax"), ["GST 18%", 18], ["", 5], ["Bad", 140], ["Odd", "abc"]]));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.problems.map((p) => p.row)).toEqual([3, 4, 5]);
  });

  it("rejects something that is not a spreadsheet", () => {
    expect(parseCatalogWorkbook("lengths", Buffer.from("not excel at all")).ok).toBe(false);
  });
});

describe("identityKey", () => {
  it("treats case and padding as the same record", () => {
    expect(identityKey("units", { code: "nos ", name: "x" })).toBe(identityKey("units", { code: "NOS", name: "y" }));
  });
});
