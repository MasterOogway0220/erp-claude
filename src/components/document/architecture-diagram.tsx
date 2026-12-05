"use client";

import { useState } from "react";

export interface ArchNode {
  id: string;
  label: string;
  sub: string;
  col: number;
  row: number;
  /** Pre-rendered explanation (plain text, technical detail, files). */
  body: React.ReactNode;
}

export interface ArchEdge {
  from: string;
  to: string;
  label: string;
}

const COLS = 4;
const ROWS = 3;
const W = 1000;
const H = 450;

/**
 * Clickable architecture map. Boxes sit on a 4 x 3 grid; an SVG underneath
 * draws the connections between box centres. Below 768px the grid becomes a
 * list and the lines are dropped; the connections are listed in the panel.
 */
export function ArchitectureDiagram({ nodes, edges }: { nodes: ArchNode[]; edges: ArchEdge[] }) {
  const [selected, setSelected] = useState(nodes.find((n) => n.id === "app")?.id ?? nodes[0].id);
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const current = byId.get(selected)!;
  const centre = (n: ArchNode) => ({ x: ((n.col + 0.5) / COLS) * W, y: ((n.row + 0.5) / ROWS) * H });
  const links = edges.filter((e) => e.from === selected || e.to === selected);

  return (
    <div>
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 hidden h-full w-full md:block"
          aria-hidden
        >
          {edges.map((e) => {
            const a = centre(byId.get(e.from)!);
            const b = centre(byId.get(e.to)!);
            const on = e.from === selected || e.to === selected;
            return (
              <line
                key={`${e.from}-${e.to}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={on ? "#4e6cad" : "#c4c2ba"}
                strokeWidth={on ? 2.5 : 1.5}
                strokeDasharray={on ? undefined : "5 5"}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
        </svg>
        <ul className="relative grid grid-cols-1 gap-3 md:grid-cols-4 md:grid-rows-3 md:gap-x-8 md:gap-y-10" aria-label="System parts">
          {nodes.map((n) => {
            const on = n.id === selected;
            return (
              <li
                key={n.id}
                className="flex items-center justify-center md:[grid-column:var(--c)] md:[grid-row:var(--r)]"
                style={{ "--c": n.col + 1, "--r": n.row + 1 } as React.CSSProperties}
              >
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setSelected(n.id)}
                  className={
                    "w-full rounded border px-3 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4e6cad] md:min-h-[5.5rem] " +
                    (on ? "border-[#4e6cad] bg-[#e8ecf5]" : "border-[#cfcdc5] bg-[#fbfaf7] hover:border-[#8e9bbd]")
                  }
                >
                  <span className="block text-sm font-semibold leading-tight">{n.label}</span>
                  <span className="mt-1 block text-xs text-[#5b5e66]">{n.sub}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-6 rounded border border-[#dcdad2] bg-[#fbfaf7] p-4 sm:p-5" aria-live="polite">
        <h3 className="text-lg font-semibold">{current.label}</h3>
        <p className="mb-3 text-sm text-[#5b5e66]">{current.sub}</p>
        {current.body}
        {links.length > 0 && (
          <div className="mt-4 border-t border-[#dcdad2] pt-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#77797f]">Connected to</p>
            <ul className="flex flex-wrap gap-2">
              {links.map((e) => {
                const other = e.from === selected ? e.to : e.from;
                return (
                  <li key={`${e.from}-${e.to}`}>
                    <button
                      type="button"
                      onClick={() => setSelected(other)}
                      className="rounded border border-[#cfcdc5] px-2 py-1 text-sm hover:border-[#4e6cad] focus-visible:outline-2 focus-visible:outline-[#4e6cad]"
                    >
                      {byId.get(other)!.label} <span className="text-[#77797f]">({e.label})</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
