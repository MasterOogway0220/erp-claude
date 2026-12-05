/**
 * Development-history model for /document/history.
 *
 * The raw commit list comes from `git log` via scripts/document/build-history.ts
 * and is stored as a JSON snapshot (Vercel builds use a shallow clone, so git
 * is never read at build or request time). Hand-written milestone definitions
 * (data/milestones.ts) split that list into readable phases. This file holds
 * the pure functions both sides share, so they can be unit tested.
 */

export interface CommitFile {
  /** Repository path. Renames are recorded as the new path. */
  path: string;
  /** Lines added; null for binary files. */
  add: number | null;
  /** Lines deleted; null for binary files. */
  del: number | null;
}

export interface Commit {
  /** Full 40-character hash. */
  sha: string;
  /** ISO 8601 author date. */
  date: string;
  /** Author display name only; emails are never stored. */
  author: string;
  subject: string;
  /** Commit body without trailers such as Co-Authored-By. */
  body: string;
  add: number;
  del: number;
  files: CommitFile[];
  /** Total files touched (files[] may be truncated). */
  fileCount: number;
  /** Module slugs this commit touched (see classifyModules). */
  modules: string[];
  /** Conventional-commit type: feat, fix, chore, refactor, docs, test, perf, other. */
  kind: string;
}

export interface MilestoneDef {
  id: string;
  title: string;
  /**
   * Hash prefix (7+ chars) of the last commit that belongs to this milestone,
   * inclusive. Milestones are listed oldest first; a milestone starts right
   * after the previous one's lastCommit.
   */
  lastCommit: string;
  /** Plain-language paragraphs: what the system could do by the end, what changed. */
  summary: string[];
  /** Short bullet lines naming the main additions. */
  highlights: string[];
}

export interface Milestone {
  id: string;
  title: string;
  summary: string[];
  highlights: string[];
  /** true when no hand-written definition covers these commits yet. */
  auto: boolean;
  from: string;
  to: string;
  add: number;
  del: number;
  modules: string[];
  commits: Commit[];
}

/** Path prefixes and subject scopes that map to a documentation module slug. */
const MODULE_RULES: { slug: string; paths: string[]; scopes: string[] }[] = [
  { slug: "masters", paths: ["/masters", "src/lib/masters", "/offer-term-templates", "/gst", "/geo", "/fx"], scopes: ["masters", "master", "catalog", "customers", "vendors", "products"] },
  { slug: "quotations", paths: ["/quotations", "src/components/quotations", "src/lib/quotations", "quotation-"], scopes: ["quotation", "quotations", "qtn"] },
  { slug: "tenders", paths: ["/tenders", "src/lib/tenders"], scopes: ["tender", "tenders"] },
  { slug: "client-po", paths: ["/client-purchase-orders"], scopes: ["client-po", "cpo"] },
  { slug: "po-acceptance", paths: ["/po-acceptance", "src/lib/po-acceptance", "po-acceptance-"], scopes: ["po-acceptance", "acceptance"] },
  { slug: "orders", paths: ["/sales", "/sales-orders", "src/components/order-wizard"], scopes: ["sales", "orders", "order", "so", "order-wizard"] },
  { slug: "order-tracking", paths: ["/po-tracking", "/traceability"], scopes: ["tracking", "po-tracking"] },
  { slug: "purchase", paths: ["/purchase", "src/lib/purchase", "purchase-order-"], scopes: ["purchase", "rfq", "pr", "po", "supplier-quotation"] },
  { slug: "inventory", paths: ["/inventory", "/warehouse", "src/lib/inventory", "issue-slip"], scopes: ["inventory", "stock", "warehouse", "grn"] },
  { slug: "quality", paths: ["/quality", "src/lib/quality", "inspection-offer", "dossier"], scopes: ["quality", "inspection", "qc", "inspection-prep"] },
  { slug: "mtc", paths: ["/mtc", "mtc-certificate"], scopes: ["mtc"] },
  { slug: "ncr", paths: ["/ncr"], scopes: ["ncr"] },
  { slug: "lab", paths: ["/lab-letters", "/lab-reports", "lab-letter"], scopes: ["lab"] },
  { slug: "dispatch-finance", paths: ["/dispatch", "invoice-pdf", "packing-list"], scopes: ["dispatch", "invoice", "payments", "finance"] },
  { slug: "reports", paths: ["/reports", "client-status-report"], scopes: ["reports", "report", "dashboard"] },
  { slug: "alerts", paths: ["/alerts", "src/lib/alerts", "/cron"], scopes: ["alerts", "alert", "cron"] },
  { slug: "admin-audit", paths: ["/admin", "src/lib/audit", "/users"], scopes: ["admin", "audit", "users"] },
  { slug: "super-admin", paths: ["/superadmin", "(platform)", "src/lib/platform", "src/components/platform", "/company"], scopes: ["platform", "superadmin", "super-admin", "company"] },
  { slug: "sandbox", paths: ["/sandbox"], scopes: ["sandbox"] },
  { slug: "auth", paths: ["src/lib/auth", "/api/auth", "(auth)", "src/middleware.ts", "src/lib/rbac.ts", "src/lib/access"], scopes: ["auth", "otp", "2fa", "rbac", "login", "security"] },
  { slug: "pdfs", paths: ["src/lib/pdf"], scopes: ["pdf", "print"] },
  { slug: "numbering", paths: ["document-numbering"], scopes: ["numbering"] },
];

/** Split "feat(quotations): add x" into type and scope. */
export function parseConventional(subject: string): { kind: string; scope: string | null } {
  const m = /^(\w+)(?:\(([^)]+)\))?!?:/.exec(subject);
  if (!m) return { kind: "other", scope: null };
  const known = ["feat", "fix", "chore", "refactor", "docs", "test", "perf", "style", "build", "ci", "revert"];
  const kind = known.includes(m[1].toLowerCase()) ? m[1].toLowerCase() : "other";
  return { kind, scope: m[2]?.toLowerCase() ?? null };
}

/**
 * Which documentation modules a commit touched, from its conventional scope
 * and its file paths. Docs, graph and lockfile churn do not count.
 */
export function classifyModules(subject: string, paths: string[]): string[] {
  const found = new Set<string>();
  const { scope } = parseConventional(subject);
  if (scope) {
    for (const part of scope.split(/[,/ ]+/)) {
      for (const rule of MODULE_RULES) if (rule.scopes.includes(part)) found.add(rule.slug);
    }
  }
  for (const p of paths) {
    if (p.startsWith("docs/") || p.startsWith("graphify-out/") || p.endsWith("package-lock.json")) continue;
    for (const rule of MODULE_RULES) {
      if (rule.paths.some((frag) => p.includes(frag))) found.add(rule.slug);
    }
  }
  return MODULE_RULES.map((r) => r.slug).filter((s) => found.has(s));
}

/** Days between two ISO dates. */
function gapDays(a: string, b: string): number {
  return Math.abs(new Date(b).getTime() - new Date(a).getTime()) / 86_400_000;
}

function summarise(id: string, title: string, commits: Commit[], def: MilestoneDef | null): Milestone {
  const modules = new Set<string>();
  let add = 0;
  let del = 0;
  for (const c of commits) {
    add += c.add;
    del += c.del;
    c.modules.forEach((m) => modules.add(m));
  }
  return {
    id,
    title,
    summary: def?.summary ?? [],
    highlights: def?.highlights ?? [],
    auto: !def,
    from: commits[0].date,
    to: commits[commits.length - 1].date,
    add,
    del,
    modules: [...modules],
    commits,
  };
}

/**
 * Split commits (oldest first) into milestones.
 *
 * Each definition claims the commits up to and including its lastCommit. If a
 * definition's lastCommit is not in the list it is skipped (it may have been
 * rebased away) and its commits fall to the next definition. Commits after the
 * last defined milestone are grouped automatically wherever two commits are
 * more than `gap` days apart, so re-running the script after new work adds
 * placeholder milestones rather than silently folding them into an old one.
 */
export function groupCommits(commits: Commit[], defs: MilestoneDef[], gap = 7): Milestone[] {
  const out: Milestone[] = [];
  const indexOf = (prefix: string) => commits.findIndex((c) => c.sha.startsWith(prefix));
  let start = 0;
  for (const def of defs) {
    const end = indexOf(def.lastCommit);
    if (end < start) continue;
    out.push(summarise(def.id, def.title, commits.slice(start, end + 1), def));
    start = end + 1;
  }
  let chunk: Commit[] = [];
  const flush = () => {
    if (!chunk.length) return;
    const first = chunk[0].date.slice(0, 10);
    out.push(summarise(`auto-${chunk[0].sha.slice(0, 7)}`, `Work from ${first}`, chunk, null));
    chunk = [];
  };
  for (const c of commits.slice(start)) {
    if (chunk.length && gapDays(chunk[chunk.length - 1].date, c.date) > gap) flush();
    chunk.push(c);
  }
  flush();
  return out;
}

/** Remove git trailers (Co-Authored-By, Signed-off-by) from a commit body. */
export function stripTrailers(body: string): string {
  return body
    .split("\n")
    .filter((l) => !/^(co-authored-by|signed-off-by|reviewed-by):/i.test(l.trim()))
    .join("\n")
    .trim();
}
