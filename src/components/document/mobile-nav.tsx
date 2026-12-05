"use client";

import { Menu, X } from "lucide-react";
import { useState } from "react";
import { NavLinks, type NavGroup } from "./nav-links";

/** Contents menu for narrow screens; the desktop sidebar is hidden there. */
export function MobileNav({ groups }: { groups: NavGroup[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="docs-mobile-nav"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 rounded border border-[#dcdad2] px-3 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-[#4e6cad]"
      >
        {open ? <X className="size-4" aria-hidden /> : <Menu className="size-4" aria-hidden />}
        Contents
      </button>
      {open && (
        <div id="docs-mobile-nav" className="absolute inset-x-0 top-full z-40 max-h-[75dvh] overflow-y-auto border-b border-[#dcdad2] bg-[#f6f5f1] px-4 py-4">
          <NavLinks groups={groups} onNavigate={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}
