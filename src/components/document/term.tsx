"use client";

import { useEffect, useId, useRef, useState } from "react";

/**
 * An inline glossary term: a dotted-underlined word that opens a small
 * definition panel on click, tap or keyboard. Escape or clicking elsewhere
 * closes it. The definition arrives as a prop from a server component, so the
 * glossary itself never ships in the client bundle.
 */
export function Term({ label, term, definition }: { label: string; term: string; definition: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <span ref={ref} className="relative inline">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="cursor-help border-b border-dotted border-[#4e6cad] text-inherit focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4e6cad]"
      >
        {label}
      </button>
      {open && (
        <span
          id={id}
          role="note"
          className="absolute left-0 top-full z-30 mt-1 block w-[min(20rem,80vw)] rounded border border-[#cfd3dc] bg-[#fbfaf7] p-3 text-left text-sm font-normal leading-snug text-[#1c1d21]"
        >
          <span className="mb-1 block font-semibold">{term}</span>
          {definition}
        </span>
      )}
    </span>
  );
}
