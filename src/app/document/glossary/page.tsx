import { PageHead } from "@/components/document/blocks";
import { Rich } from "@/components/document/rich-text";
import { docsAuthed } from "@/lib/document/gate";
import { glossary } from "@/lib/document/content";
import type { GlossaryEntry } from "@/lib/document/content/types";

export const metadata = { title: "Glossary" };

const ORDER: GlossaryEntry["category"][] = ["Piping", "Trade documents", "Quality", "Accounting and tax", "Software"];

export default async function GlossaryPage() {
  if (!(await docsAuthed())) return null;
  return (
    <>
      <PageHead
        eyebrow="Reference"
        title="Glossary"
        lead="The words this business and this system use, in plain language. Underlined words elsewhere in the documentation open these same definitions."
      />
      <nav aria-label="Categories" className="mb-10 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {ORDER.map((c) => (
          <a key={c} href={`#${c.replace(/\s+/g, "-").toLowerCase()}`} className="text-[#2f4a85] underline-offset-2 hover:underline">
            {c}
          </a>
        ))}
      </nav>
      <div className="max-w-3xl space-y-12">
        {ORDER.map((cat) => {
          const items = glossary.filter((g) => g.category === cat).sort((a, b) => a.term.localeCompare(b.term));
          if (!items.length) return null;
          const id = cat.replace(/\s+/g, "-").toLowerCase();
          return (
            <section key={cat} id={id} aria-labelledby={`${id}-h`} className="scroll-mt-20">
              <h2 id={`${id}-h`} className="mb-3 border-b border-[#cfcdc5] pb-1 text-xl font-semibold">
                {cat}
              </h2>
              <dl className="divide-y divide-[#e4e2da]">
                {items.map((g) => (
                  <div key={g.id} id={`term-${g.id}`} className="scroll-mt-20 py-3">
                    <dt className="font-semibold">{g.term}</dt>
                    <dd className="mt-1 space-y-2 leading-relaxed text-[#2c2e33]">
                      <p>
                        <Rich text={g.short} />
                      </p>
                      {g.long && (
                        <p className="text-sm text-[#4a4c52]">
                          <Rich text={g.long} />
                        </p>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          );
        })}
      </div>
    </>
  );
}
