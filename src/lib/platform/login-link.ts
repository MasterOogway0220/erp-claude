/**
 * Company login links: every company the super admin onboards gets its own
 * sign-in page at /c/<slug>/login (and optionally its own domain), branded
 * with its name and logo. A sign-in made through a company's link only
 * accepts that company's users.
 *
 * The main /login stays open to everyone for now (decided 2026-12-05: lock it
 * down once more clients are live). The link is a second barrier, not the
 * only one: every record is already scoped to the signed-in user's company.
 *
 * Pure, so the NextAuth callback, API routes, middleware and the console can
 * all import it.
 */

/** Paths a slug may not take, so a link can never shadow a real route. */
const RESERVED = new Set(["login", "api", "admin", "superadmin", "document", "c", "new", "www", "app"]);

const SLUG = /^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$/;

/** "Acme Tubes Pvt. Ltd." -> "acme-tubes-pvt-ltd". May be "" for odd names. */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

export function isValidSlug(slug: unknown): slug is string {
  return typeof slug === "string" && SLUG.test(slug) && !RESERVED.has(slug) && !slug.includes("--");
}

/**
 * First free slug for a company name: base, base-2, base-3, ...
 * `taken` answers whether a slug is already used.
 */
export async function uniqueSlug(name: string, taken: (slug: string) => Promise<boolean>): Promise<string> {
  let base = slugify(name);
  if (!isValidSlug(base)) base = `company-${base}`.slice(0, 50).replace(/-+$/g, "");
  if (!isValidSlug(base)) base = "company";
  for (let n = 1; n < 1000; n++) {
    const candidate = n === 1 ? base : `${base.slice(0, 55)}-${n}`;
    if (isValidSlug(candidate) && !(await taken(candidate))) return candidate;
  }
  throw new Error("Could not find a free login link");
}

export function loginPathFor(slug: string): string {
  return `/c/${slug}/login`;
}

const DOMAIN = /^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/** "https://ERP.Acme.com/" -> "erp.acme.com"; null when blank. */
export function normalizeDomain(input: string | null | undefined): string | null {
  const v = (input ?? "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/:\d+$/, "");
  return v === "" ? null : v;
}

export function isValidDomain(domain: unknown): domain is string {
  return typeof domain === "string" && DOMAIN.test(domain);
}

/**
 * Hosts that serve the main app, where /login is the shared sign-in page.
 * Anything else reaching /login is treated as a company's custom domain.
 */
export function isPrimaryHost(host: string, primaryHosts: string[]): boolean {
  const h = host.toLowerCase().replace(/:\d+$/, "");
  if (h === "localhost" || h === "127.0.0.1" || h.endsWith(".vercel.app")) return true;
  return primaryHosts.some((p) => p === h);
}

/** Primary hosts from env: NEXTAUTH_URL's host plus PRIMARY_HOSTS (comma list). */
export function primaryHostsFromEnv(env: Record<string, string | undefined>): string[] {
  const hosts: string[] = [];
  try {
    if (env.NEXTAUTH_URL) hosts.push(new URL(env.NEXTAUTH_URL).hostname.toLowerCase());
  } catch {
    /* malformed NEXTAUTH_URL: ignore, PRIMARY_HOSTS still applies */
  }
  for (const h of (env.PRIMARY_HOSTS ?? "").split(",")) {
    const n = normalizeDomain(h);
    if (n) hosts.push(n);
  }
  return hosts;
}

/**
 * Whether a user may sign in through a company link. The platform operator
 * never signs in on a company's page; everyone else only on their own.
 */
export function companyLinkAllows(
  user: { role: string; companyId: string | null },
  linkCompanyId: string | null
): boolean {
  if (!linkCompanyId) return false;
  if (user.role === "SUPER_ADMIN") return false;
  return user.companyId === linkCompanyId;
}
