import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { checkAccess } from "@/lib/rbac";
import { createAuditLog } from "@/lib/audit";
import { invalidateMasters } from "@/lib/cache/master-cache";
import { catalogScope, inCatalog } from "@/lib/masters/catalog-scope";
import {
  IDENTITY,
  MAX_IMPORT_BYTES,
  TEMPLATES,
  identityKey,
  isCatalogKind,
  parseCatalogWorkbook,
  templateWorkbook,
  type CatalogKind,
  type ImportRow,
} from "@/lib/masters/catalog-import";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Params = { params: Promise<{ kind: string }> };

/** GET: the Excel template for this catalog (headers + an example row). */
export async function GET(_request: NextRequest, { params }: Params) {
  const { authorized, response } = await checkAccess("masters", "read");
  if (!authorized) return response!;
  const { kind } = await params;
  if (!isCatalogKind(kind)) return NextResponse.json({ error: "Unknown master" }, { status: 404 });

  const file = templateWorkbook(kind);
  return new NextResponse(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${kind}-template.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}

/**
 * POST multipart `file`: adds the sheet's rows to the company's own catalog.
 * All-or-nothing on validation; rows already in the list (or repeated in the
 * file) are skipped and counted.
 *
 * Only for companies that keep their own catalog. The shared catalog (NPipe)
 * is maintained by its own seed scripts and is not changed from here.
 */
export async function POST(request: NextRequest, { params }: Params) {
  const { authorized, session, response, companyId } = await checkAccess("masters", "write");
  if (!authorized) return response!;
  const { kind } = await params;
  if (!isCatalogKind(kind)) return NextResponse.json({ error: "Unknown master" }, { status: 404 });

  const scope = await catalogScope(companyId);
  if (!scope.own || !scope.companyId) {
    return NextResponse.json({ error: "Excel upload is available for companies that keep their own masters." }, { status: 403 });
  }

  let file: File | null = null;
  try {
    const form = await request.formData();
    const f = form.get("file");
    file = f instanceof File ? f : null;
  } catch {
    return NextResponse.json({ error: "Send the file as a form upload." }, { status: 400 });
  }
  if (!file) return NextResponse.json({ error: "Choose an Excel file to upload." }, { status: 400 });
  if (file.size > MAX_IMPORT_BYTES) {
    return NextResponse.json({ error: "The file is larger than 5 MB." }, { status: 400 });
  }

  const parsed = parseCatalogWorkbook(kind, Buffer.from(await file.arrayBuffer()));
  if (!parsed.ok) {
    return NextResponse.json({ error: "The file was not imported. Fix these rows and upload again.", problems: parsed.problems }, { status: 400 });
  }

  try {
    const existing = await existingKeys(kind, scope.companyId);
    const fresh: ImportRow[] = [];
    let skipped = 0;
    for (const { data } of parsed.rows) {
      if (kind === "additional-specs" && !data.product) data.product = "ALL";
      const key = identityKey(kind, data);
      if (existing.has(key)) {
        skipped++;
        continue;
      }
      existing.add(key);
      fresh.push(data);
    }

    const created = fresh.length ? await insert(kind, scope.companyId, fresh) : 0;

    await createAuditLog({
      tableName: tableName(kind),
      recordId: scope.companyId,
      action: "CREATE",
      fieldName: "excelImport",
      newValue: `Imported ${created} ${TEMPLATES[kind].label.toLowerCase()} from "${file.name.slice(0, 120)}" (${skipped} already present)`,
      userId: session.user.id,
      companyId: scope.companyId,
    });
    if (kind === "units") invalidateMasters("units");
    if (kind === "tax") invalidateMasters("tax-rates");

    return NextResponse.json({ created, skipped });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "Some rows were added by someone else meanwhile. Upload the file again." }, { status: 409 });
    }
    console.error("[catalog-import] failed:", error);
    return NextResponse.json({ error: "Import failed. Nothing was saved." }, { status: 500 });
  }
}

function tableName(kind: CatalogKind): string {
  return {
    products: "ProductSpecMaster",
    sizes: "SizeMaster",
    lengths: "LengthMaster",
    "dimensional-standards": "DimensionalStandardMaster",
    "additional-specs": "AdditionalSpecOption",
    units: "UomMaster",
    tax: "TaxMaster",
  }[kind];
}

/** Identity keys of the rows already in this company's catalog. */
async function existingKeys(kind: CatalogKind, companyId: string): Promise<Set<string>> {
  const scope = { own: true, companyId, where: { companyId }, cacheKey: companyId };
  const where = inCatalog(scope);
  const select = Object.fromEntries(IDENTITY[kind].map((k) => [k, true]));
  const rows: Record<string, unknown>[] = await (() => {
    switch (kind) {
      case "products": return prisma.productSpecMaster.findMany({ where, select });
      case "sizes": return prisma.sizeMaster.findMany({ where, select });
      case "lengths": return prisma.lengthMaster.findMany({ where, select });
      case "dimensional-standards": return prisma.dimensionalStandardMaster.findMany({ where, select });
      case "additional-specs": return prisma.additionalSpecOption.findMany({ where, select });
      case "units": return prisma.uomMaster.findMany({ where, select });
      case "tax": return prisma.taxMaster.findMany({ where, select });
    }
  })();
  return new Set(
    rows.map((r) =>
      identityKey(
        kind,
        Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v == null ? null : v instanceof Date ? v : String(v)]))
      )
    )
  );
}

/** One transaction, so a failure part-way saves nothing. */
async function insert(kind: CatalogKind, companyId: string, rows: ImportRow[]): Promise<number> {
  const s = (v: unknown) => (v == null ? null : String(v));
  const n = (v: unknown) => (v == null ? null : Number(v));
  const d = (v: unknown) => (v instanceof Date ? v : null);
  return prisma.$transaction(async (tx) => {
    switch (kind) {
      case "products":
        return (await tx.productSpecMaster.createMany({
          data: rows.map((r) => ({
            companyId,
            product: String(r.product),
            category: s(r.category) as never,
            specification: s(r.specification),
            grade: s(r.grade),
            material: s(r.material),
            additionalSpec: s(r.additionalSpec),
            ends: s(r.ends),
            size: s(r.size),
            length: s(r.length),
          })),
        })).count;
      case "sizes":
        return (await tx.sizeMaster.createMany({
          data: rows.map((r) => ({
            companyId,
            sizeLabel: String(r.sizeLabel),
            od: Number(r.od),
            wt: Number(r.wt),
            weight: Number(r.weight),
            pipeType: String(r.pipeType) as never,
            nps: n(r.nps),
            schedule: s(r.schedule),
          })),
        })).count;
      case "lengths":
        return (await tx.lengthMaster.createMany({ data: rows.map((r) => ({ companyId, label: String(r.label) })) })).count;
      case "dimensional-standards":
        return (await tx.dimensionalStandardMaster.createMany({
          data: rows.map((r) => ({ companyId, name: String(r.name), code: String(r.code) })),
        })).count;
      case "additional-specs":
        return (await tx.additionalSpecOption.createMany({
          data: rows.map((r) => ({ companyId, product: String(r.product ?? "ALL"), specName: String(r.specName) })),
        })).count;
      case "units":
        return (await tx.uomMaster.createMany({ data: rows.map((r) => ({ companyId, code: String(r.code), name: String(r.name) })) })).count;
      case "tax":
        return (await tx.taxMaster.createMany({
          data: rows.map((r) => ({
            companyId,
            name: String(r.name),
            percentage: Number(r.percentage),
            code: s(r.code),
            taxType: s(r.taxType),
            hsnCode: s(r.hsnCode),
            effectiveFrom: d(r.effectiveFrom),
            effectiveTo: d(r.effectiveTo),
          })),
        })).count;
    }
  });
}
