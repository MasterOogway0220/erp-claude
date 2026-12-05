import { prisma } from "@/lib/prisma";

/**
 * Which catalog rows (products, sizes, lengths, dimensional standards,
 * additional specs, units, tax rates) a company sees and may change.
 *
 * Two kinds of company:
 *
 * - Companies that existed before the ERP became a product (NPipe, its test
 *   company) share one steel catalog. Their reads were deliberately unscoped
 *   (the test company has to see NPipe's catalog), and they still are, with
 *   one exception: rows that belong to a company with its own catalog.
 *   While no such company exists this is every row, i.e. exactly what these
 *   companies saw before.
 *
 * - Companies onboarded from the super admin console (`ownCatalog = true`)
 *   start with an empty catalog, fill it by hand or by Excel upload, and see
 *   and change only their own rows.
 *
 * Existing rows are never modified; nothing about NPipe's catalog changes.
 */
export interface CatalogScope {
  /** true: the company keeps its own catalog. */
  own: boolean;
  companyId: string | null;
  /** Prisma where-fragment selecting the visible rows; `{}` = every row. */
  where: Record<string, unknown>;
  /** master-cache key: one shared entry for the shared catalog, one per own catalog. */
  cacheKey: string | null;
}

export async function catalogScope(companyId: string | null | undefined): Promise<CatalogScope> {
  const id = companyId || null;
  const company = id
    ? await prisma.companyMaster.findFirst({ where: { id }, select: { ownCatalog: true } })
    : null;

  if (id && company?.ownCatalog) {
    return { own: true, companyId: id, where: { companyId: id }, cacheKey: id };
  }

  const ownCatalogs = await prisma.companyMaster.findMany({ where: { ownCatalog: true }, select: { id: true } });
  const where =
    ownCatalogs.length === 0
      ? {}
      : { OR: [{ companyId: null }, { companyId: { notIn: ownCatalogs.map((c) => c.id) } }] };
  return { own: false, companyId: id, where, cacheKey: null };
}

/** `where` for a list query: the caller's filters, limited to the visible rows. */
export function inCatalog(scope: CatalogScope, filters: Record<string, unknown> = {}): Record<string, unknown> {
  if (Object.keys(scope.where).length === 0) return filters;
  if (Object.keys(filters).length === 0) return scope.where;
  return { AND: [scope.where, filters] };
}

/** `where` for one row by id, only if the caller's catalog contains it. */
export function catalogRow(scope: CatalogScope, id: string): Record<string, unknown> {
  return inCatalog(scope, { id });
}

/**
 * Narrows a "is this still used?" count to the company's own documents when
 * it keeps its own catalog, so one company can neither be blocked by, nor
 * learn about, another company's quotations and orders. Shared-catalog
 * companies keep the original, unscoped count.
 */
export function usageScope(scope: CatalogScope, relation: string): Record<string, unknown> {
  return scope.own ? { [relation]: { companyId: scope.companyId } } : {};
}
