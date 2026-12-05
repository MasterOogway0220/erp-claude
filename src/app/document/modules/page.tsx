import Link from "next/link";
import { PageHead } from "@/components/document/blocks";
import { P } from "@/components/document/rich-text";
import { docsAuthed } from "@/lib/document/gate";
import { modulesByGroup } from "@/lib/document/content";

export const metadata = { title: "All modules" };

export default async function ModulesIndex() {
  if (!(await docsAuthed())) return null;
  return (
    <>
      <PageHead
        eyebrow="Modules"
        title="All modules"
        lead="Grouped the way the business works: the foundation everything relies on, then selling, buying and stock, quality, money, and the platform underneath."
      />
      <div className="max-w-4xl space-y-10">
        {modulesByGroup().map(({ group, items }) => (
          <section key={group} aria-labelledby={`g-${group}`}>
            <h2 id={`g-${group}`} className="mb-3 border-b border-[#cfcdc5] pb-1 text-lg font-semibold">
              {group}
            </h2>
            <ul className="divide-y divide-[#e4e2da]">
              {items.map((m) => (
                <li key={m.slug} className="py-3 sm:grid sm:grid-cols-[14rem_1fr] sm:gap-6">
                  <Link href={`/document/modules/${m.slug}`} className="font-semibold text-[#2f4a85] underline-offset-2 hover:underline">
                    {m.title}
                  </Link>
                  <P text={m.summary} className="text-sm leading-relaxed text-[#4a4c52]" />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
