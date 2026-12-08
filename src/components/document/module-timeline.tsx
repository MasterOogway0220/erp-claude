"use client";

import { useEffect, useRef, useState } from "react";
import type { TimelineBranch } from "@/lib/document/module-timeline";

const ROW = 40;
const TOP = 34;
const PAD = 14;

const DOT: Record<string, string> = { feat: "#4e6cad", fix: "#b5573f" };
const dotColour = (kind: string) => DOT[kind] ?? "#8a8c92";

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

function range(b: TimelineBranch) {
  const a = day(b.from);
  const z = day(b.to);
  return a === z ? a : `${a} to ${z}`;
}

/**
 * A module's history drawn like a git graph: the trunk (first build) runs
 * along the top for the module's whole life; every later change leaves the
 * trunk on its first commit's date, runs on its own lane, and rejoins on its
 * last. One dot per commit (blue feature, red fix, grey other). Branch names
 * are real buttons in the left column, so the graph works by keyboard; below
 * 640px only that column and the detail panel are shown.
 */
export function ModuleTimeline({ branches }: { branches: TimelineBranch[] }) {
  const [selected, setSelected] = useState(branches[0]?.id);
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (!branches.length) return <p className="text-[#5b5e66]">No commits are tagged with this module yet.</p>;

  const t = (iso: string) => new Date(iso).getTime();
  const start = Math.min(...branches.map((b) => t(b.from)));
  const end = Math.max(...branches.map((b) => t(b.to)), start + 86_400_000);
  const x = (iso: string) => PAD + ((t(iso) - start) / (end - start)) * Math.max(width - 2 * PAD, 1);
  const y = (i: number) => TOP + i * ROW + ROW / 2;
  const height = TOP + branches.length * ROW + 8;
  const current = branches.find((b) => b.id === selected) ?? branches[0];

  const months: { label: string; at: string }[] = [];
  for (let d = new Date(start); d.getTime() <= end; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
    const first = new Date(d.getFullYear(), d.getMonth(), 1);
    if (first.getTime() >= start) months.push({ label: first.toLocaleDateString("en-GB", { month: "short", year: "2-digit" }), at: first.toISOString() });
  }

  return (
    <div>
      <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-[minmax(10rem,15rem)_1fr]">
        <ol className="sm:pt-[34px]" aria-label="Changes, oldest first">
          {branches.map((b) => {
            const on = b.id === current.id;
            return (
              <li key={b.id} className="sm:h-10">
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setSelected(b.id)}
                  title={b.title}
                  className={
                    "mb-1 flex h-9 w-full items-center gap-2 rounded px-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-[#4e6cad] " +
                    (on ? "bg-[#e8ecf5] font-semibold text-[#1c1d21]" : "text-[#3a3c42] hover:bg-[#efeee8]")
                  }
                >
                  <span className={"truncate " + (b.ungrouped ? "italic" : "")}>{b.trunk ? `First build: ${b.title}` : b.title}</span>
                </button>
              </li>
            );
          })}
        </ol>

        <div ref={wrap} className="hidden min-w-0 sm:block">
          {width > 0 && (
            <svg width={width} height={height} role="img" aria-label="Timeline graph of the changes listed beside it">
              {months.map((m) => (
                <g key={m.at}>
                  <line x1={x(m.at)} x2={x(m.at)} y1={18} y2={height} stroke="#e4e2db" />
                  {x(m.at) < width - 40 && (
                    <text x={x(m.at) + 3} y={13} fontSize={11} fill="#77797f">
                      {m.label}
                    </text>
                  )}
                </g>
              ))}
              <line x1={PAD} x2={width - PAD} y1={y(0)} y2={y(0)} stroke="#4e6cad" strokeWidth={3} strokeLinecap="round" />
              {branches.map((b, i) => {
                if (i === 0) return null;
                const on = b.id === current.id;
                const a = x(b.from);
                const z = Math.max(x(b.to), a + 6);
                const stroke = on ? "#2f4a85" : b.ungrouped ? "#d3d1c9" : "#b9c1d6";
                const bend = Math.min(18, (y(i) - y(0)) / 2);
                // Forks off the trunk and ends at its last commit: drawing the
                // merge back as well doubled the vertical lines on busy modules.
                return (
                  <path
                    key={b.id}
                    d={`M${a - bend},${y(0)} C${a},${y(0)} ${a - bend},${y(i)} ${a},${y(i)} L${z},${y(i)}`}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={on ? 2.5 : 1.5}
                    strokeDasharray={b.ungrouped ? "4 4" : undefined}
                    className="cursor-pointer"
                    onClick={() => setSelected(b.id)}
                  />
                );
              })}
              {branches.map((b, i) =>
                b.commits.map((c) => (
                  <circle
                    key={c.sha}
                    cx={x(c.date)}
                    cy={y(i)}
                    r={b.id === current.id ? 4.5 : 3.5}
                    fill={dotColour(c.kind)}
                    stroke="#fbfaf7"
                    strokeWidth={1.5}
                    className="cursor-pointer"
                    onClick={() => setSelected(b.id)}
                  >
                    <title>{`${day(c.date)}: ${c.subject}`}</title>
                  </circle>
                )),
              )}
            </svg>
          )}
          <p className="mt-1 flex gap-4 text-xs text-[#5b5e66]">
            <span><span className="mr-1 inline-block size-2 rounded-full bg-[#4e6cad]" />New feature</span>
            <span><span className="mr-1 inline-block size-2 rounded-full bg-[#b5573f]" />Fix</span>
            <span><span className="mr-1 inline-block size-2 rounded-full bg-[#8a8c92]" />Other</span>
            <span>Dashed: not written up yet</span>
          </p>
        </div>
      </div>

      <div className="mt-6 rounded border border-[#dcdad2] bg-[#fbfaf7] p-4 sm:p-5" aria-live="polite">
        <p className="text-sm font-medium text-[#4e6cad]">
          {current.trunk ? "First build" : current.ungrouped ? "Not written up yet" : "Change"} · {range(current)} · {current.commits.length}{" "}
          {current.commits.length === 1 ? "commit" : "commits"}
        </p>
        <h3 className="mt-1 text-lg font-semibold">{current.title}</h3>
        <p className="mt-2 max-w-3xl leading-relaxed">{current.summary}</p>
        <ol className="mt-4 space-y-1.5 border-t border-[#dcdad2] pt-3 text-sm">
          {current.commits.map((c) => (
            <li key={c.sha} className="grid grid-cols-[6.5rem_1fr] gap-2">
              <span className="text-[#5b5e66]">{day(c.date)}</span>
              <span>
                <span className="mr-2 inline-block size-2 rounded-full align-middle" style={{ background: dotColour(c.kind) }} aria-hidden />
                {c.subject} <span className="font-mono text-xs text-[#77797f]">{c.sha.slice(0, 7)}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
