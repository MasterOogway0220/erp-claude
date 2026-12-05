import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FileList, PageHead, Section, TechDetail } from "@/components/document/blocks";
import { P, Rich } from "@/components/document/rich-text";
import { docsAuthed } from "@/lib/document/gate";
import { moduleBySlug, modules } from "@/lib/document/content";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const m = moduleBySlug.get(slug);
  return { title: m ? m.title : "Module" };
}

const linkCls = "font-medium text-[#2f4a85] underline underline-offset-2 hover:text-[#1c1d21]";

function connectionHref(slug: string) {
  if (slug === "system") return { href: "/document/system", title: "System design" };
  if (slug === "system-deep") return { href: "/document/system/deep", title: "Under the hood" };
  const m = moduleBySlug.get(slug);
  return m ? { href: `/document/modules/${m.slug}`, title: m.title } : null;
}

export default async function ModulePage({ params }: Params) {
  if (!(await docsAuthed())) return null;
  const { slug } = await params;
  const m = moduleBySlug.get(slug);
  if (!m) notFound();

  const i = modules.indexOf(m);
  const prev = modules[i - 1];
  const next = modules[i + 1];
  const toc = [
    ["purpose", "What it is for"],
    ["screens", "Screens"],
    ["flow", "Step by step"],
    ["data", "What it stores"],
    ["rules", "Rules"],
    ...(m.gaps?.length ? [["gaps", "Known gaps"]] : []),
    ["connections", "Connections"],
    ["technical", "For developers"],
  ];

  return (
    <>
      <PageHead eyebrow={m.group} title={m.title} lead={m.summary} />

      <nav aria-label="On this page" className="mb-12 flex max-w-4xl flex-wrap gap-x-4 gap-y-1 text-sm">
        {toc.map(([id, label]) => (
          <a key={id} href={`#${id}`} className="text-[#2f4a85] underline-offset-2 hover:underline">
            {label}
          </a>
        ))}
      </nav>

      <Section id="purpose" title="What it is for">
        <div className="max-w-3xl space-y-3 leading-relaxed">
          {m.purpose.map((p, k) => (
            <P key={k} text={p} />
          ))}
          <p className="text-[#3a3c42]">
            <span className="font-semibold">Who uses it: </span>
            <Rich text={m.whoUsesIt} />
          </p>
        </div>
      </Section>

      <Section id="screens" title="Screens" intro="Where to find it in the ERP.">
        <dl className="max-w-4xl divide-y divide-[#dcdad2] rounded border border-[#dcdad2] bg-[#fbfaf7] text-sm">
          {m.screens.map((s) => (
            <div key={s.path + s.name} className="px-3 py-2.5 sm:grid sm:grid-cols-[15rem_1fr] sm:gap-4">
              <dt>
                <span className="block font-semibold">{s.name}</span>
                <span className="break-all font-mono text-xs text-[#77797f]">{s.path}</span>
              </dt>
              <dd className="mt-1 leading-relaxed sm:mt-0">
                <Rich text={s.what} />
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="flow" title="Step by step">
        <ol className="space-y-5">
          {m.flow.map((f, k) => (
            <li key={k} className="grid grid-cols-[2rem_1fr] gap-3">
              <span className="flex size-8 items-center justify-center rounded-full border border-[#4e6cad] font-mono text-sm text-[#2f4a85]" aria-hidden>
                {k + 1}
              </span>
              <div className="max-w-3xl">
                <h3 className="font-semibold">{f.title}</h3>
                <P text={f.plain} className="leading-relaxed text-[#2c2e33]" />
                {f.technical && (
                  <TechDetail>
                    <P text={f.technical} />
                  </TechDetail>
                )}
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="data" title="What it stores" intro="The database tables behind this module. The full list, with every column, is on the Under the hood page.">
        <dl className="max-w-3xl divide-y divide-[#e4e2da] border-y border-[#e4e2da]">
          {m.data.map((d) => (
            <div key={d.model} className="py-2.5 sm:grid sm:grid-cols-[13rem_1fr] sm:gap-4">
              <dt className="font-mono text-sm font-semibold">{d.model}</dt>
              <dd className="text-sm leading-relaxed">
                <Rich text={d.plain} />
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm">
          <Link href="/document/system/deep#data-model" className={linkCls}>
            Open the data model explorer
          </Link>
        </p>
      </Section>

      <Section id="rules" title="Rules">
        <ul className="max-w-3xl list-disc space-y-3 pl-5 leading-relaxed">
          {m.rules.map((r, k) => (
            <li key={k}>
              <Rich text={r.plain} />
              {r.technical && (
                <TechDetail>
                  <P text={r.technical} />
                </TechDetail>
              )}
            </li>
          ))}
        </ul>
      </Section>

      {m.gaps && m.gaps.length > 0 && (
        <Section id="gaps" title="Known gaps" intro="What does not work yet, or works differently from what you might expect. Recorded from the code, not from wishes.">
          <ul className="max-w-3xl list-disc space-y-2 rounded border border-[#cfcdc5] bg-[#f1f0eb] py-3 pl-8 pr-4 leading-relaxed">
            {m.gaps.map((g, k) => (
              <li key={k}>
                <Rich text={g} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section id="connections" title="Connections" intro="Which other parts of the system this module feeds or depends on.">
        <ul className="max-w-3xl space-y-2.5">
          {m.connections.map((c) => {
            const target = connectionHref(c.slug);
            return (
              <li key={c.slug} className="leading-relaxed">
                {target ? (
                  <Link href={target.href} className={linkCls}>
                    {target.title}
                  </Link>
                ) : (
                  <span className="font-semibold">{c.slug}</span>
                )}
                {": "}
                <Rich text={c.how} />
              </li>
            );
          })}
        </ul>
      </Section>

      <Section id="technical" title="For developers" intro="How the module is built. Paths are relative to the repository root; each file also has an explainer under docs/code/.">
        <div className="max-w-3xl space-y-3">
          {m.technical.map((t) => (
            <TechDetail key={t.heading} label={t.heading}>
              {t.body.map((p, k) => (
                <P key={k} text={p} />
              ))}
              {t.files && <FileList files={t.files} />}
            </TechDetail>
          ))}
        </div>
      </Section>

      <nav aria-label="Other modules" className="mt-4 flex max-w-4xl flex-wrap justify-between gap-4 border-t border-[#dcdad2] pt-5 text-sm">
        {prev ? (
          <Link href={`/document/modules/${prev.slug}`} className={linkCls}>
            Previous: {prev.title}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={`/document/modules/${next.slug}`} className={linkCls}>
            Next: {next.title}
          </Link>
        )}
      </nav>
    </>
  );
}
