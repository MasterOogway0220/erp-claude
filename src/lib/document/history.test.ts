import { describe, expect, it } from "vitest";
import { classifyModules, groupCommits, parseConventional, stripTrailers, type Commit, type MilestoneDef } from "./history";

function commit(sha: string, date: string, extra: Partial<Commit> = {}): Commit {
  return {
    sha: sha.padEnd(40, "0"),
    date,
    author: "Dev",
    subject: "feat: x",
    body: "",
    add: 10,
    del: 2,
    files: [],
    fileCount: 0,
    modules: [],
    kind: "feat",
    ...extra,
  };
}

const def = (id: string, lastCommit: string): MilestoneDef => ({ id, title: id, lastCommit, summary: [`${id} summary`], highlights: [] });

describe("groupCommits", () => {
  const commits = [
    commit("aaa1111", "2026-01-01T10:00:00Z", { modules: ["quotations"] }),
    commit("bbb2222", "2026-01-02T10:00:00Z", { modules: ["purchase"] }),
    commit("ccc3333", "2026-01-03T10:00:00Z"),
    commit("ddd4444", "2026-02-01T10:00:00Z"),
    commit("eee5555", "2026-02-02T10:00:00Z"),
    commit("fff6666", "2026-03-15T10:00:00Z"),
  ];

  it("assigns commits up to and including each lastCommit", () => {
    const groups = groupCommits(commits, [def("one", "bbb2222"), def("two", "ddd4444")]);
    expect(groups[0].commits.map((c) => c.sha.slice(0, 7))).toEqual(["aaa1111", "bbb2222"]);
    expect(groups[1].commits.map((c) => c.sha.slice(0, 7))).toEqual(["ccc3333", "ddd4444"]);
    expect(groups[0].auto).toBe(false);
    expect(groups[0].summary).toEqual(["one summary"]);
  });

  it("totals lines and unions modules", () => {
    const [g] = groupCommits(commits, [def("one", "bbb2222")]);
    expect(g.add).toBe(20);
    expect(g.del).toBe(4);
    expect(g.modules.sort()).toEqual(["purchase", "quotations"]);
    expect(g.from).toBe("2026-01-01T10:00:00Z");
    expect(g.to).toBe("2026-01-02T10:00:00Z");
  });

  it("groups commits after the last definition by date gaps, marked auto", () => {
    const groups = groupCommits(commits, [def("one", "ccc3333")], 7);
    expect(groups.map((g) => g.auto)).toEqual([false, true, true]);
    expect(groups[1].commits.map((c) => c.sha.slice(0, 7))).toEqual(["ddd4444", "eee5555"]);
    expect(groups[2].commits.map((c) => c.sha.slice(0, 7))).toEqual(["fff6666"]);
    expect(groups[1].title).toBe("Work from 2026-02-01");
  });

  it("skips a definition whose lastCommit is missing, folding its commits forward", () => {
    const groups = groupCommits(commits, [def("gone", "9999999"), def("two", "ccc3333")]);
    expect(groups[0].id).toBe("two");
    expect(groups[0].commits).toHaveLength(3);
  });

  it("covers every commit exactly once", () => {
    const groups = groupCommits(commits, [def("one", "aaa1111"), def("two", "eee5555")]);
    expect(groups.flatMap((g) => g.commits)).toHaveLength(commits.length);
  });

  it("returns nothing for an empty history", () => {
    expect(groupCommits([], [def("one", "aaa1111")])).toEqual([]);
  });
});

describe("parseConventional", () => {
  it("reads type and scope", () => {
    expect(parseConventional("feat(quotations): add x")).toEqual({ kind: "feat", scope: "quotations" });
    expect(parseConventional("fix: y")).toEqual({ kind: "fix", scope: null });
    expect(parseConventional("Initial commit")).toEqual({ kind: "other", scope: null });
  });
});

describe("classifyModules", () => {
  it("uses scope and paths, ignoring docs", () => {
    expect(classifyModules("fix(mtc): z", [])).toEqual(["mtc"]);
    expect(classifyModules("chore: x", ["src/app/api/quotations/route.ts", "docs/code/src/app/api/purchase/x.md"])).toEqual(["quotations"]);
  });
});

describe("stripTrailers", () => {
  it("drops co-author lines", () => {
    expect(stripTrailers("Body line\n\nCo-Authored-By: A <a@b.c>")).toBe("Body line");
  });
});
