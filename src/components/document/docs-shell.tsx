import Link from "next/link";
import { modulesByGroup } from "@/lib/document/content";
import { MobileNav } from "./mobile-nav";
import { NavLinks, type NavGroup } from "./nav-links";

function navGroups(): NavGroup[] {
  return [
    {
      label: "Start",
      items: [
        { href: "/document", title: "Start here" },
        { href: "/document/system", title: "System design: the big picture" },
        { href: "/document/system/deep", title: "System design: under the hood" },
        { href: "/document/modules", title: "All modules" },
        { href: "/document/history", title: "Development history" },
        { href: "/document/glossary", title: "Glossary" },
      ],
    },
    ...modulesByGroup().map(({ group, items }) => ({
      label: group,
      items: items.map((m) => ({ href: `/document/modules/${m.slug}`, title: m.title })),
    })),
  ];
}

/** Frame for every signed-in /document page: header, sidebar, content column. */
export function DocsShell({ children }: { children: React.ReactNode }) {
  const groups = navGroups();
  return (
    <div className="min-h-dvh bg-[#f6f5f1] text-[#1c1d21]">
      <a href="#docs-main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-[#fbfaf7] focus:px-3 focus:py-2">
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-[#dcdad2] bg-[#f6f5f1]">
        <div className="relative mx-auto flex h-14 max-w-[90rem] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <MobileNav groups={groups} />
            <Link href="/document" className="whitespace-nowrap font-semibold tracking-tight">
              <span className="hidden sm:inline">ERP </span>documentation
            </Link>
          </div>
          <form method="post" action="/api/document/logout">
            <button type="submit" className="whitespace-nowrap rounded px-2 py-1 text-sm text-[#5b5e66] hover:text-[#1c1d21] focus-visible:outline-2 focus-visible:outline-[#4e6cad]">
              Sign out
            </button>
          </form>
        </div>
      </header>
      <div className="mx-auto flex max-w-[90rem] gap-10 px-4 sm:px-6">
        <aside className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-64 shrink-0 overflow-y-auto border-r border-[#dcdad2] py-6 pr-4 lg:block">
          <NavLinks groups={groups} />
        </aside>
        <main id="docs-main" className="min-w-0 flex-1 py-8 pb-24 sm:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
