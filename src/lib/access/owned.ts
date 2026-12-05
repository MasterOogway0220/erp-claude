import { NextResponse } from "next/server";
import { NO_COMPANY } from "@/lib/rbac";

/**
 * Company-ownership helpers for API routes: the one way to load a record by
 * an id that came from the URL or the request body.
 *
 * Why: the ERP is sold to many companies sharing one database. A lookup like
 * `prisma.x.findUnique({ where: { id } })` returns another company's row to
 * anyone who guesses or copies its id (IDOR). Every by-id read, update,
 * delete, email, PDF or status change must first prove the row belongs to the
 * caller's company. These helpers make that the short path.
 *
 * Usage, record with its own companyId:
 *
 *     const so = await prisma.salesOrder.findFirst({ where: ownedWhere(id, companyId) });
 *     if (!so) return notFound("Sales order");
 *
 * Child record without companyId, through its parent:
 *
 *     const item = await prisma.salesOrderItem.findFirst({
 *       where: { id: itemId, salesOrder: ownedRelation(companyId) },
 *     });
 *
 * Several foreign ids from a request body:
 *
 *     const bad = await firstForeignRef(companyId, [
 *       ["Customer", body.customerId, (w) => prisma.customerMaster.count({ where: w })],
 *       ["Quotation", body.quotationId, (w) => prisma.quotation.count({ where: w })],
 *     ]);
 *     if (bad) return notFound(bad);
 *
 * All of them fail closed: with no company they match nothing.
 */

/** `{ id, companyId }` for a model that has its own `companyId` column. */
export function ownedWhere(id: string, companyId: string | null | undefined): { id: string; companyId: string } {
  return { id, companyId: companyId || NO_COMPANY };
}

/** `{ companyId }` to nest under a relation: `{ id, parent: ownedRelation(companyId) }`. */
export function ownedRelation(companyId: string | null | undefined): { companyId: string } {
  return { companyId: companyId || NO_COMPANY };
}

/**
 * 404, not 403: answering "forbidden" would confirm that another company's id
 * exists.
 */
export function notFound(what = "Record"): NextResponse {
  return NextResponse.json({ error: `${what} not found` }, { status: 404 });
}

type RefCheck = [label: string, id: unknown, count: (where: { id: string; companyId: string }) => Promise<number>];

/**
 * Checks foreign ids supplied in a request body (customerId, vendorId,
 * quotationId, ...) all belong to the caller's company. Empty / null ids are
 * skipped (the field is optional). Returns the label of the first id that does
 * not belong, or null when all are fine. Runs the counts in parallel.
 */
export async function firstForeignRef(
  companyId: string | null | undefined,
  checks: RefCheck[]
): Promise<string | null> {
  const present = checks.filter(([, id]) => typeof id === "string" && id !== "");
  const counts = await Promise.all(present.map(([, id, count]) => count(ownedWhere(id as string, companyId))));
  const index = counts.findIndex((n) => n === 0);
  return index === -1 ? null : present[index][0];
}
