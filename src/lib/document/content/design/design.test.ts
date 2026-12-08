import { describe, expect, it } from "vitest";
import history from "../../data/history.json";
import { modules } from "../index";
import type { DesignDiagram, ModuleDesign } from "../types";
import { designs } from "./index";

const commits = (history as { commits: { sha: string; modules: string[] }[] }).commits;
/** Every design file in this folder, registered or not, so a new file is checked before it is wired in. */
const onDisk = Object.entries(import.meta.glob<{ design: ModuleDesign }>(["./*.ts", "!./index.ts", "!./*.test.ts"], { eager: true })).map(([file, mod]) => ({ file, design: mod.design }));

function checkDiagram(d: DesignDiagram, where: string) {
  expect(d.nodes.length, `${where}: at least 3 boxes`).toBeGreaterThanOrEqual(3);
  expect(d.nodes.length, `${where}: at most 14 boxes`).toBeLessThanOrEqual(14);
  const ids = new Set<string>();
  const cells = new Set<string>();
  for (const n of d.nodes) {
    expect(ids.has(n.id), `${where}: duplicate id ${n.id}`).toBe(false);
    ids.add(n.id);
    expect(n.col >= 0 && n.col <= 4 && n.row >= 0 && n.row <= 4, `${where}: ${n.id} outside the 5 x 5 grid`).toBe(true);
    const cell = `${n.col},${n.row}`;
    expect(cells.has(cell), `${where}: ${n.id} overlaps another box at ${cell}`).toBe(false);
    cells.add(cell);
    expect(n.plain.length, `${where}: ${n.id} needs a plain explanation`).toBeGreaterThan(20);
  }
  for (const e of d.edges) {
    expect(ids.has(e.from) && ids.has(e.to), `${where}: edge ${e.from} -> ${e.to} names a missing box`).toBe(true);
  }
}

describe("module designs", () => {
  it("every design file is registered in design/index.ts", () => {
    expect(onDisk.map((f) => f.design.slug).sort()).toEqual(designs.map((d) => d.slug).sort());
  });

  for (const { file, design: d } of onDisk) {
    describe(d.slug, () => {
      it("belongs to a documented module and its file is named after it", () => {
        expect(file).toBe(`./${d.slug}.ts`);
        expect(modules.some((m) => m.slug === d.slug)).toBe(true);
      });
      it("has a valid high-level diagram", () => checkDiagram(d.hld, `${d.slug} hld`));
      it("has a valid low-level diagram", () => checkDiagram(d.lld, `${d.slug} lld`));
      it("themes name real commits of this module, each claimed once", () => {
        const ids = new Set<string>();
        const seen = new Set<string>();
        for (const t of d.themes) {
          expect(ids.has(t.id), `duplicate theme id ${t.id}`).toBe(false);
          ids.add(t.id);
          for (const p of t.commits) {
            expect(p.length, `${t.id}: use 10-character prefixes`).toBeGreaterThanOrEqual(7);
            const c = commits.find((x) => x.sha.startsWith(p));
            expect(c, `${t.id}: unknown commit ${p}`).toBeDefined();
            expect(c!.modules, `${t.id}: commit ${p} is not tagged ${d.slug}`).toContain(d.slug);
            expect(seen.has(p), `${t.id}: commit ${p} claimed twice`).toBe(false);
            seen.add(p);
          }
        }
      });
    });
  }
});
