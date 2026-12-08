/**
 * Snapshot the git history for /document/history.
 *
 *   npx tsx scripts/document/build-history.ts            # history of HEAD
 *   npx tsx scripts/document/build-history.ts master     # history of a ref
 *
 *   npx tsx scripts/document/build-history.ts --merge    # what `npm run build` runs
 *
 * Writes src/lib/document/data/history.json. A full run needs a full clone.
 * --merge is for builds (Vercel clones shallow, so older history is missing):
 * it keeps the committed snapshot and appends only the commits it does not
 * have yet, and it never fails the build: with no git, or any error, the
 * committed snapshot is used as is. Commit the JSON from a full run now and
 * then so the snapshot stays the source of truth. Milestone summaries live in
 * src/lib/document/data/milestones.ts and are merged at render time, so
 * re-running this keeps them; commits newer than the last milestone show up as
 * "Work from <date>" groups until a milestone is written for them.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { classifyModules, groupCommits, parseConventional, stripTrailers, type Commit, type CommitFile } from "../../src/lib/document/history";
import { milestones } from "../../src/lib/document/data/milestones";

const merge = process.argv.includes("--merge");
const ref = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "HEAD";
const OUT = path.join(process.cwd(), "src/lib/document/data/history.json");
/** Per-commit file list cap; fileCount keeps the real total. */
const MAX_FILES = 40;
/** Generated or vendored paths that would drown the real numbers. */
const IGNORED = [/^graphify-out\//, /(^|\/)package-lock\.json$/, /^\.next\//];

function git(args: string[]): string {
  return execFileSync("git", args, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
}

if (merge) {
  // A build must never fail because of the docs history.
  process.on("uncaughtException", (e) => {
    console.warn(`docs history: kept the committed snapshot (${e.message.split("\n")[0]})`);
    process.exit(0);
  });
  if (git(["rev-parse", "--is-shallow-repository"]).trim() === "true") {
    try {
      execFileSync("git", ["fetch", "--unshallow", "--quiet"], { stdio: "ignore", timeout: 60_000 });
    } catch {
      // No reachable remote (common on CI): merge what the clone has.
    }
  }
} else if (git(["rev-parse", "--is-shallow-repository"]).trim() === "true") {
  console.error("This is a shallow clone; the snapshot would be incomplete. Run `git fetch --unshallow` first.");
  process.exit(1);
}

/** "src/{old => new}/a.ts" and "old => new" both resolve to the new path. */
function renamedPath(p: string): string {
  return p.replace(/\{([^{}]*) => ([^{}]*)\}/g, "$2").replace(/^.* => (.*)$/, "$1").replace(/\/\//g, "/");
}

const raw = git([
  "log",
  ref,
  "--reverse",
  "--no-merges",
  "--date-order",
  "--numstat",
  "--format=%x1e%H%x1f%aI%x1f%an%x1f%s%x1f%b%x1f",
]);

let commits: Commit[] = [];
for (const record of raw.split("\x1e")) {
  if (!record.trim()) continue;
  const [sha, date, author, subject, body, stat = ""] = record.split("\x1f");
  const all: CommitFile[] = [];
  for (const line of stat.split("\n")) {
    const m = /^(-|\d+)\t(-|\d+)\t(.+)$/.exec(line.trim());
    if (!m) continue;
    const p = renamedPath(m[3]);
    if (IGNORED.some((re) => re.test(p))) continue;
    all.push({ path: p, add: m[1] === "-" ? null : Number(m[1]), del: m[2] === "-" ? null : Number(m[2]) });
  }
  const add = all.reduce((s, f) => s + (f.add ?? 0), 0);
  const del = all.reduce((s, f) => s + (f.del ?? 0), 0);
  const files = [...all].sort((a, b) => (b.add ?? 0) + (b.del ?? 0) - ((a.add ?? 0) + (a.del ?? 0))).slice(0, MAX_FILES);
  commits.push({
    sha,
    date,
    author: author.trim(),
    subject: subject.trim(),
    body: stripTrailers(body ?? ""),
    add,
    del,
    files,
    fileCount: all.length,
    modules: classifyModules(subject, all.map((f) => f.path)),
    kind: parseConventional(subject).kind,
  });
}

if (merge) {
  const saved = JSON.parse(readFileSync(OUT, "utf8")) as { commits: Commit[] };
  const known = new Set(saved.commits.map((c) => c.sha));
  const fresh = commits.filter((c) => !known.has(c.sha));
  // In a shallow clone the oldest visible commit has no parent, so git lists
  // every file as added: trust it only if the snapshot already knows it.
  if (fresh.length && fresh[0] === commits[0] && git(["rev-parse", "--is-shallow-repository"]).trim() === "true") {
    console.warn("docs history: the clone is too shallow to reach the snapshot, so some commits are missing. Run a full build-history and commit the JSON.");
    fresh.shift();
  }
  if (!fresh.length) {
    console.log(`docs history: snapshot already has all ${saved.commits.length} commits.`);
    process.exit(0);
  }
  commits = [...saved.commits, ...fresh];
  console.log(`docs history: added ${fresh.length} new commit(s) to the snapshot.`);
}

const head = git(["rev-parse", ref]).trim();
writeFileSync(OUT, JSON.stringify({ generatedAt: new Date().toISOString(), ref, head, commits }) + "\n");

const groups = groupCommits(commits, milestones);
const auto = groups.filter((g) => g.auto);
console.log(`Wrote ${commits.length} commits to ${path.relative(process.cwd(), OUT)} (${groups.length} milestones).`);
if (auto.length) {
  console.log(`${auto.length} group(s) have no written summary yet; add them to src/lib/document/data/milestones.ts:`);
  for (const g of auto) console.log(`  ${g.title}: ${g.commits.length} commits, last ${g.commits[g.commits.length - 1].sha.slice(0, 10)}`);
}
