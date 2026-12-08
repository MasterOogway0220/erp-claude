"use client";

import { useEffect, useRef, useState } from "react";

export interface ViewTab {
  id: string;
  label: string;
  hint: string;
  content: React.ReactNode;
}

/**
 * Tabs for a module's three views (high-level, low-level, history). The
 * active tab is kept in the URL hash, so a link can open a module straight on
 * its history. Arrow keys move between tabs (WAI-ARIA tabs pattern); every
 * panel is server-rendered and only hidden, so nothing loads on switch.
 */
export function ViewTabs({ tabs }: { tabs: ViewTab[] }) {
  const [active, setActive] = useState(tabs[0].id);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const fromHash = () => {
      const id = window.location.hash.slice(1);
      if (tabs.some((t) => t.id === id)) setActive(id);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [tabs]);

  const choose = (i: number) => {
    const id = tabs[i].id;
    setActive(id);
    history.replaceState(null, "", `#${id}`);
    refs.current[i]?.focus();
  };

  return (
    <div>
      <div role="tablist" aria-label="Ways to look at this module" className="mb-6 flex flex-wrap gap-2 border-b border-[#dcdad2]">
        {tabs.map((t, i) => {
          const on = t.id === active;
          return (
            <button
              key={t.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={on}
              aria-controls={`panel-${t.id}`}
              tabIndex={on ? 0 : -1}
              onClick={() => choose(i)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") choose((i + 1) % tabs.length);
                if (e.key === "ArrowLeft") choose((i - 1 + tabs.length) % tabs.length);
              }}
              className={
                "-mb-px border-b-2 px-3 pb-2.5 pt-1 text-left focus-visible:outline-2 focus-visible:outline-[#4e6cad] " +
                (on ? "border-[#2f4a85] text-[#1c1d21]" : "border-transparent text-[#5b5e66] hover:text-[#1c1d21]")
              }
            >
              <span className="block font-semibold">{t.label}</span>
              <span className="block text-xs text-[#77797f]">{t.hint}</span>
            </button>
          );
        })}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={t.id !== active}>
          {t.content}
        </div>
      ))}
    </div>
  );
}
