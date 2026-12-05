"use client";

import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export interface ChainItem {
  id: string;
  label: string;
  side: "customer" | "us" | "supplier";
  module: string;
  moduleTitle: string;
  /** Pre-rendered explanation. */
  body: React.ReactNode;
}

const SIDE: Record<ChainItem["side"], { label: string; cls: string }> = {
  customer: { label: "From the customer", cls: "border-dashed" },
  us: { label: "Raised by us", cls: "border-solid" },
  supplier: { label: "From the supplier", cls: "border-dotted" },
};

/**
 * The document chain as a row of clickable steps. Each step reveals what the
 * document is, who raises it, and links to the module that handles it.
 * Previous / Next buttons walk the chain in order.
 */
export function ChainDiagram({ steps }: { steps: ChainItem[] }) {
  const [index, setIndex] = useState(0);
  const step = steps[index];

  return (
    <div>
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-2" aria-label="Document chain">
        {steps.map((s, i) => {
          const on = i === index;
          return (
            <li key={s.id} className="flex items-center gap-1">
              <button
                type="button"
                aria-pressed={on}
                aria-label={`${i + 1}. ${s.label}, ${SIDE[s.side].label}`}
                onClick={() => setIndex(i)}
                className={
                  "rounded border-2 px-2.5 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4e6cad] " +
                  SIDE[s.side].cls +
                  (on ? " border-[#4e6cad] bg-[#e8ecf5] font-semibold" : " border-[#b9b7af] bg-[#fbfaf7] hover:border-[#4e6cad]")
                }
              >
                {s.label}
              </button>
              {i < steps.length - 1 && <ArrowRight className="size-3.5 shrink-0 text-[#9a9890]" aria-hidden />}
            </li>
          );
        })}
      </ol>

      <ul className="mt-3 flex flex-wrap gap-4 text-xs text-[#5b5e66]" aria-label="Legend">
        {Object.values(SIDE).map((s) => (
          <li key={s.label} className="flex items-center gap-1.5">
            <span className={`inline-block h-3 w-5 rounded-sm border-2 border-[#77797f] ${s.cls}`} aria-hidden />
            {s.label}
          </li>
        ))}
      </ul>

      <div className="mt-5 rounded border border-[#dcdad2] bg-[#fbfaf7] p-4 sm:p-5" aria-live="polite">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#77797f]">
          Step {index + 1} of {steps.length} · {SIDE[step.side].label}
        </p>
        <h3 className="mt-1 text-lg font-semibold">{step.label}</h3>
        <div className="mt-2 leading-relaxed">{step.body}</div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <Link href={`/document/modules/${step.module}`} className="text-sm font-medium text-[#2f4a85] underline underline-offset-2 hover:text-[#1c1d21]">
            Read about {step.moduleTitle}
          </Link>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              disabled={index === 0}
              className="inline-flex items-center gap-1 rounded border border-[#cfcdc5] px-2.5 py-1 text-sm disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-[#4e6cad]"
            >
              <ChevronLeft className="size-4" aria-hidden /> Previous
            </button>
            <button
              type="button"
              onClick={() => setIndex((i) => Math.min(steps.length - 1, i + 1))}
              disabled={index === steps.length - 1}
              className="inline-flex items-center gap-1 rounded border border-[#cfcdc5] px-2.5 py-1 text-sm disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-[#4e6cad]"
            >
              Next <ChevronRight className="size-4" aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
