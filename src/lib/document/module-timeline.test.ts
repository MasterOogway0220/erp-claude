import { describe, expect, it } from "vitest";
import { buildModuleTimeline } from "./module-timeline";
import type { Commit } from "./history";

const c = (sha: string, date: string, modules = ["quotations"]): Commit => ({
  sha: sha.padEnd(40, "0"),
  date,
  author: "Dev",
  subject: `feat: ${sha}`,
  body: "",
  add: 1,
  del: 0,
  files: [],
  fileCount: 1,
  modules,
  kind: "feat",
});

const commits = [
  c("aaaaaaaaaa", "2026-02-11T10:00:00+05:30"),
  c("bbbbbbbbbb", "2026-02-12T10:00:00+05:30"),
  c("cccccccccc", "2026-03-01T10:00:00+05:30"),
  c("dddddddddd", "2026-03-05T10:00:00+05:30", ["orders"]),
  c("eeeeeeeeee", "2026-04-02T10:00:00+05:30"),
  c("ffffffffff", "2026-04-20T10:00:00+05:30"),
];

describe("buildModuleTimeline", () => {
  it("only takes commits that touched the module", () => {
    const b = buildModuleTimeline(commits, "quotations", []);
    expect(b.flatMap((x) => x.commits).some((x) => x.sha.startsWith("dddd"))).toBe(false);
  });

  it("puts themed commits on named branches and makes the earliest the trunk", () => {
    const b = buildModuleTimeline(commits, "quotations", [
      { id: "rev", title: "Revisions", summary: "", commits: ["cccccccccc"] },
      { id: "first", title: "First build", summary: "", commits: ["aaaaaaaaaa", "bbbbbbbbbb"] },
    ]);
    expect(b.map((x) => x.id)).toEqual(["first", "rev", "ungrouped-2026-04"]);
    expect(b[0].trunk).toBe(true);
    expect(b[0].from).toBe("2026-02-11T10:00:00+05:30");
    expect(b[0].to).toBe("2026-02-12T10:00:00+05:30");
    expect(b.filter((x) => x.trunk)).toHaveLength(1);
  });

  it("never drops an unthemed commit: groups it by month", () => {
    const b = buildModuleTimeline(commits, "quotations", [{ id: "first", title: "First", summary: "", commits: ["aaaaaaaaaa"] }]);
    const ungrouped = b.filter((x) => x.ungrouped);
    expect(ungrouped.map((x) => x.id)).toEqual(["ungrouped-2026-02", "ungrouped-2026-03", "ungrouped-2026-04"]);
    expect(ungrouped.find((x) => x.id === "ungrouped-2026-04")!.commits).toHaveLength(2);
    expect(b.flatMap((x) => x.commits)).toHaveLength(5);
  });

  it("gives a commit claimed twice to the first theme and ignores short prefixes", () => {
    const b = buildModuleTimeline(commits, "quotations", [
      { id: "one", title: "One", summary: "", commits: ["aaaaaaaaaa"] },
      { id: "two", title: "Two", summary: "", commits: ["aaaaaaaaaa", "bbb"] },
    ]);
    expect(b.find((x) => x.id === "two")).toBeUndefined();
    expect(b.find((x) => x.id === "one")!.commits).toHaveLength(1);
  });
});
