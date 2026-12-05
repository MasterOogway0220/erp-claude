"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface NavGroup {
  label: string;
  items: { href: string; title: string }[];
}

/** Sidebar links with the current page marked. Titles only, no content. */
export function NavLinks({ groups, onNavigate }: { groups: NavGroup[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Documentation" className="space-y-5 text-sm">
      {groups.map((g) => (
        <div key={g.label}>
          <p className="mb-1.5 px-2 text-xs font-semibold uppercase tracking-wide text-[#77797f]">{g.label}</p>
          <ul className="space-y-px">
            {g.items.map((item) => {
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={
                      "block rounded px-2 py-1.5 focus-visible:outline-2 focus-visible:outline-[#4e6cad] " +
                      (active ? "bg-[#e8ecf5] font-semibold text-[#2f4a85]" : "text-[#3a3c42] hover:bg-[#ecebe5]")
                    }
                  >
                    {item.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
