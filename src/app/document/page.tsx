import Link from "next/link";
import { PageHead, Section } from "@/components/document/blocks";
import { ChainDiagram } from "@/components/document/chain-diagram";
import { P } from "@/components/document/rich-text";
import { docsAuthed } from "@/lib/document/gate";
import { moduleBySlug, modulesByGroup } from "@/lib/document/content";
import { documentChain } from "@/lib/document/content/system";
import { historyMeta } from "@/lib/document/history-data";

export const metadata = { title: "Start here" };

const READING_PATH = [
  { href: "/document/system", title: "The big picture", text: "What the pieces are and how they talk to each other, in one diagram." },
  { href: "/document/modules/quotations", title: "Follow one order", text: "Start with Quotations, then use the links at the bottom of each module to walk the chain." },
  { href: "/document/glossary", title: "Learn the words", text: "NB, SCH, MTC, heat number and the rest, in plain language." },
  { href: "/document/system/deep", title: "Under the hood", text: "For developers: request lifecycle, logins and companies, numbering, files, the data model." },
  { href: "/document/history", title: "How it was built", text: "Every change since the first day, grouped into phases with plain summaries." },
];

export default async function DocumentHome() {
  if (!(await docsAuthed())) return null;
  const meta = historyMeta();
  const chain = documentChain.map((s) => ({
    id: s.id,
    label: s.label,
    side: s.side,
    module: s.module,
    moduleTitle: moduleBySlug.get(s.module)?.title ?? s.module,
    body: <P text={s.plain} />,
  }));

  return (
    <>
      <PageHead
        eyebrow="Documentation"
        title="How this ERP works"
        lead="This ERP runs the day-to-day business of a company that trades steel pipes, {{fitting|fittings}} and {{flange|flanges}}: pricing a customer's enquiry, taking the order, buying the material, checking its quality, sending it out and getting paid. Every one of those steps leaves a document, and the ERP keeps all of them in one place, linked together."
      />

      <Section id="start" title="Start here">
        <ol className="max-w-3xl divide-y divide-[#dcdad2] border-y border-[#dcdad2]">
          {READING_PATH.map((r, i) => (
            <li key={r.href}>
              <Link href={r.href} className="flex gap-4 py-3 hover:bg-[#f1f0eb] focus-visible:outline-2 focus-visible:outline-[#4e6cad]">
                <span className="w-6 shrink-0 text-right font-mono text-sm text-[#77797f]">{i + 1}</span>
                <span>
                  <span className="block font-semibold text-[#2f4a85]">{r.title}</span>
                  <span className="block text-sm text-[#4a4c52]">{r.text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </Section>

      <Section
        id="what"
        title="Who it is for"
        intro="The ERP started as the in-house system of NPS Piping Solutions (NPipe), its first customer. It is now being turned into a product that many trading companies can use, each seeing only its own data. The people who use it day to day are sales, purchase, stores, quality control and accounts staff, plus the company's administrators."
      >
        <dl className="grid max-w-3xl grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
          {[
            ["Modules", String(modulesByGroup().reduce((s, g) => s + g.items.length, 0))],
            ["Database tables", "115"],
            ["Changes since Feb 2026", meta.total.toLocaleString("en-IN")],
            ["Server routes", "200+"],
          ].map(([k, v]) => (
            <div key={k} className="border-t border-[#cfcdc5] pt-2">
              <dt className="text-xs text-[#5b5e66]">{k}</dt>
              <dd className="text-2xl font-semibold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section
        id="chain"
        title="The document chain"
        intro="Everything in the ERP hangs off one chain of documents, from a customer's first enquiry to their payment. Select any step to see what it is and who raises it. The middle of the chain (requisition to goods receipt) only happens when the material is not already in stock."
      >
        <ChainDiagram steps={chain} />
      </Section>

      <Section id="modules" title="The modules" intro="Each module has its own page: what it is for, the screens, the steps, the rules, and the technical detail for developers.">
        <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
          {modulesByGroup().map(({ group, items }) => (
            <div key={group}>
              <h3 className="mb-2 border-b border-[#cfcdc5] pb-1 text-sm font-semibold uppercase tracking-wide text-[#5b5e66]">{group}</h3>
              <ul className="space-y-2.5">
                {items.map((m) => (
                  <li key={m.slug}>
                    <Link href={`/document/modules/${m.slug}`} className="font-semibold text-[#2f4a85] underline-offset-2 hover:underline">
                      {m.title}
                    </Link>
                    <P text={m.summary} className="text-sm leading-snug text-[#4a4c52]" />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section id="status" title="Honest status" intro="Where the system is today, including what is not finished.">
        <ul className="max-w-3xl list-disc space-y-2 pl-5 leading-relaxed">
          <li>
            <P text="Every module in the list above is built and part of the running system. Individual module pages list their own known gaps." className="inline" />
          </li>
          <li>
            <P text="Per-role permissions are switched off by the owner's decision: anyone who can log in can open every module. The role rules are kept in the code so they can be switched back on." className="inline" />
          </li>
          <li>
            <P text="Several companies already share one installation, and records carry a company. Since December 2026 a missing company hides data instead of showing it; a full check of every screen and a central safeguard are still in progress (phase 4 of the platform plan)." className="inline" />
          </li>
          <li>
            <P text="Two gaps matter before selling to companies outside Maharashtra and to auditors: invoices decide the tax split by comparing the customer's state with Maharashtra, and the MTC screen has an Auto Generate Results button that fills test results with made-up values inside the specification range. Both are described on their module pages." className="inline" />
          </li>
          <li>
            <P text="The {{super-admin}} console for running the ERP as a product can onboard companies, watch usage, step in to support them, and (from December 2026) set each company's plan, modules, user limit, brand colour and logo. The database change that plans need was not yet applied to the live database at the time of writing; logos on PDFs and the support tools are planned." className="inline" />
          </li>
        </ul>
      </Section>
    </>
  );
}
