import snapshot from "./data/history.json";
import { milestones as defs } from "./data/milestones";
import { groupCommits, type Commit, type Milestone } from "./history";
import type { ChangeTheme } from "./content/types";
import { buildModuleTimeline, type TimelineBranch } from "./module-timeline";
import { plainText } from "./rich";

/**
 * Server-side access to the committed history snapshot. Imported only by
 * server components and the /api/document routes, never by client code, so
 * the ~700 KB snapshot stays off the browser bundle and behind the gate.
 */

interface Snapshot {
  generatedAt: string;
  ref: string;
  head: string;
  commits: Commit[];
}

const data = snapshot as Snapshot;
let grouped: Milestone[] | null = null;

export function historyMilestones(): Milestone[] {
  grouped ??= groupCommits(data.commits, defs);
  return grouped;
}

export function historyMeta() {
  const c = data.commits;
  return {
    generatedAt: data.generatedAt,
    head: data.head,
    total: c.length,
    first: c[0]?.date ?? null,
    last: c[c.length - 1]?.date ?? null,
    authors: new Set(c.map((x) => x.author.toLowerCase())).size,
  };
}

/** One module's trunk-and-branches timeline, summaries as plain text for the client graph. */
export function moduleTimeline(slug: string, themes: ChangeTheme[]): TimelineBranch[] {
  return buildModuleTimeline(data.commits, slug, themes).map((b) => ({ ...b, summary: plainText(b.summary) }));
}

const bySha = new Map(data.commits.map((c) => [c.sha, c]));

/** Full commit by 40-char hash, or null. */
export function findCommit(sha: string): Commit | null {
  return bySha.get(sha) ?? null;
}
