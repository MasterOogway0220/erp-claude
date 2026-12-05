import { describe, expect, it } from "vitest";
import { tokenize, termIds, plainText } from "../rich";
import { milestones } from "../data/milestones";
import { glossary, glossaryById, moduleBySlug, modules } from "./index";
import { architectureEdges, architectureNodes, deepTopics, documentChain, requestLifecycle } from "./system";

/** Every prose string reachable from the content, for the checks below. */
function allProse(): string[] {
  const out: string[] = [];
  for (const m of modules) {
    out.push(m.summary, m.whoUsesIt, ...m.purpose, ...(m.gaps ?? []));
    m.screens.forEach((s) => out.push(s.what));
    m.flow.forEach((f) => out.push(f.plain, f.technical ?? ""));
    m.data.forEach((d) => out.push(d.plain));
    m.rules.forEach((r) => out.push(r.plain, r.technical ?? ""));
    m.connections.forEach((c) => out.push(c.how));
    m.technical.forEach((t) => out.push(...t.body));
  }
  glossary.forEach((g) => out.push(g.short, g.long ?? ""));
  architectureNodes.forEach((n) => out.push(n.plain, n.technical));
  documentChain.forEach((s) => out.push(s.plain));
  requestLifecycle.forEach((s) => out.push(s.plain, s.technical));
  deepTopics.forEach((t) => out.push(...t.plain, ...t.technical));
  return out.filter(Boolean);
}

describe("rich text tokenizer", () => {
  it("splits text, code and terms", () => {
    expect(tokenize("An {{MTC}} for `x` and {{heat|heat number}}.")).toEqual([
      { kind: "text", value: "An " },
      { kind: "term", id: "MTC", label: "MTC" },
      { kind: "text", value: " for " },
      { kind: "code", value: "x" },
      { kind: "text", value: " and " },
      { kind: "term", id: "heat", label: "heat number" },
      { kind: "text", value: "." },
    ]);
    expect(plainText("a {{heat|heat no}} `b`")).toBe("a heat no b");
  });
});

describe("documentation content", () => {
  it("has unique module slugs", () => {
    expect(new Set(modules.map((m) => m.slug)).size).toBe(modules.length);
  });

  it("uses only glossary ids that exist", () => {
    const missing = new Set<string>();
    for (const p of allProse()) for (const id of termIds(p)) if (!glossaryById.has(id)) missing.add(id);
    expect([...missing]).toEqual([]);
  });

  it("has unique glossary ids", () => {
    expect(new Set(glossary.map((g) => g.id)).size).toBe(glossary.length);
  });

  it("links only to modules that exist", () => {
    const bad: string[] = [];
    for (const m of modules) for (const c of m.connections) if (!["system", "system-deep"].includes(c.slug) && !moduleBySlug.has(c.slug)) bad.push(`${m.slug} -> ${c.slug}`);
    for (const s of documentChain) if (!moduleBySlug.has(s.module)) bad.push(`chain ${s.id} -> ${s.module}`);
    for (const t of deepTopics) if (t.module && !moduleBySlug.has(t.module)) bad.push(`deep ${t.id} -> ${t.module}`);
    expect(bad).toEqual([]);
  });

  it("diagram edges reference real nodes", () => {
    const ids = new Set(architectureNodes.map((n) => n.id));
    for (const e of architectureEdges) {
      expect(ids.has(e.from)).toBe(true);
      expect(ids.has(e.to)).toBe(true);
    }
  });

  it("uses no em dashes or emoji in copy (frontend rules 8 and 9)", () => {
    const texts = [...allProse(), ...modules.map((m) => m.title), ...milestones.flatMap((m) => [m.title, ...m.summary, ...m.highlights])];
    const offenders = texts.filter((t) => /—|\p{Extended_Pictographic}/u.test(t));
    expect(offenders).toEqual([]);
  });
});
