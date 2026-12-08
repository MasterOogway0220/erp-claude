/**
 * Builds one module's development timeline for /document/modules/[slug]:
 * a trunk (how the module was first built) and dated branches (each later
 * named change), from the git snapshot plus the hand-written ChangeThemes.
 * Pure, so it is unit tested; the page and the diagram only render it.
 */
import type { ChangeTheme } from "./content/types";
import type { Commit } from "./history";

export interface TimelineCommit {
  sha: string;
  date: string;
  subject: string;
  kind: string;
  author: string;
}

export interface TimelineBranch {
  id: string;
  title: string;
  summary: string;
  /** true for the first branch: how the module was first built. */
  trunk: boolean;
  /** true when no hand-written theme claims these commits yet. */
  ungrouped: boolean;
  from: string;
  to: string;
  commits: TimelineCommit[];
}

const toTimeline = (c: Commit): TimelineCommit => ({ sha: c.sha, date: c.date, subject: c.subject, kind: c.kind, author: c.author });

const monthLabel = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

/**
 * Commits that touched `slug`, split into branches. A theme claims a commit by
 * hash prefix; a commit claimed by two themes goes to the first. Unclaimed
 * commits are grouped by calendar month into "not yet grouped" branches, so a
 * new commit is never missing from the timeline even before anyone names it.
 * Branches are ordered by first commit date; the earliest is the trunk.
 */
export function buildModuleTimeline(all: Commit[], slug: string, themes: ChangeTheme[]): TimelineBranch[] {
  const mine = all.filter((c) => c.modules.includes(slug)).sort((a, b) => a.date.localeCompare(b.date));
  const claimed = new Set<string>();
  const branches: TimelineBranch[] = [];

  for (const t of themes) {
    const commits = mine.filter((c) => !claimed.has(c.sha) && t.commits.some((p) => p.length >= 7 && c.sha.startsWith(p)));
    commits.forEach((c) => claimed.add(c.sha));
    if (!commits.length) continue;
    branches.push({
      id: t.id,
      title: t.title,
      summary: t.summary,
      trunk: false,
      ungrouped: false,
      from: commits[0].date,
      to: commits[commits.length - 1].date,
      commits: commits.map(toTimeline),
    });
  }

  const byMonth = new Map<string, Commit[]>();
  for (const c of mine) {
    if (claimed.has(c.sha)) continue;
    const key = c.date.slice(0, 7);
    byMonth.set(key, [...(byMonth.get(key) ?? []), c]);
  }
  for (const [key, commits] of byMonth) {
    branches.push({
      id: `ungrouped-${key}`,
      title: `Other changes, ${monthLabel(commits[0].date)}`,
      summary: "Changes to this module that have not been written up as a named change yet. Open a commit to see what it did.",
      trunk: false,
      ungrouped: true,
      from: commits[0].date,
      to: commits[commits.length - 1].date,
      commits: commits.map(toTimeline),
    });
  }

  branches.sort((a, b) => a.from.localeCompare(b.from));
  if (branches[0]) branches[0].trunk = true;
  return branches;
}
