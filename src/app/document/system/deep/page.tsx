import Link from "next/link";
import { FileList, PageHead, Section, TechDetail } from "@/components/document/blocks";
import { DataModelExplorer } from "@/components/document/data-model-explorer";
import { P } from "@/components/document/rich-text";
import { docsAuthed } from "@/lib/document/gate";
import { deepTopics, modelGroups, requestLifecycle } from "@/lib/document/content/system";
import schema from "@/lib/document/data/schema.json";
import type { ParsedSchema } from "@/lib/document/schema-parse";

export const metadata = { title: "System design: under the hood" };

export default async function DeepPage() {
  if (!(await docsAuthed())) return null;

  const parsed = schema as ParsedSchema;
  const byName = new Map(parsed.models.map((m) => [m.name, m]));
  const listed = new Set(modelGroups.flatMap((g) => g.models));
  const groups = [
    ...modelGroups.map((g) => ({ title: g.title, models: g.models.flatMap((n) => (byName.has(n) ? [byName.get(n)!] : [])) })),
    { title: "Other", models: parsed.models.filter((m) => !listed.has(m.name)) },
  ].filter((g) => g.models.length);
  const companyOwned = parsed.models.filter((m) => m.companyOwned).length;

  return (
    <>
      <PageHead
        eyebrow="System design"
        title="Under the hood"
        lead="The low-level design: how a request is handled, how logins and companies work, how numbers, files, PDFs and the sandbox work, and every table in the database. Each topic starts in plain words; the technical detail is one click away."
      />

      <nav aria-label="On this page" className="mb-12 max-w-3xl rounded border border-[#dcdad2] bg-[#fbfaf7] p-4 text-sm">
        <p className="mb-2 font-semibold">On this page</p>
        <ul className="grid gap-1 sm:grid-cols-2">
          <li><a className="text-[#2f4a85] underline-offset-2 hover:underline" href="#lifecycle">Request lifecycle</a></li>
          {deepTopics.map((t) => (
            <li key={t.id}>
              <a className="text-[#2f4a85] underline-offset-2 hover:underline" href={`#${t.id}`}>{t.title}</a>
            </li>
          ))}
          <li><a className="text-[#2f4a85] underline-offset-2 hover:underline" href="#data-model">The data model</a></li>
        </ul>
      </nav>

      <Section id="lifecycle" title="Request lifecycle" intro="Every save goes through the same six stages. The technical notes name the code that runs at each one.">
        <div className="overflow-x-auto rounded border border-[#dcdad2]">
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="bg-[#f1f0eb] text-left">
              <tr>
                <th scope="col" className="w-10 px-3 py-2 font-medium">#</th>
                <th scope="col" className="px-3 py-2 font-medium">Stage</th>
                <th scope="col" className="px-3 py-2 font-medium">In the code</th>
              </tr>
            </thead>
            <tbody>
              {requestLifecycle.map((s, i) => (
                <tr key={s.title} className="border-t border-[#dcdad2] align-top">
                  <td className="px-3 py-2 font-mono text-[#77797f]">{i + 1}</td>
                  <td className="px-3 py-2">
                    <span className="block font-semibold">{s.title}</span>
                    <P text={s.plain} className="text-[#4a4c52]" />
                  </td>
                  <td className="px-3 py-2 text-[#2c2e33]">
                    <P text={s.technical} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {deepTopics.map((t) => (
        <Section key={t.id} id={t.id} title={t.title}>
          <div className="max-w-3xl space-y-3 leading-relaxed">
            {t.plain.map((p, i) => (
              <P key={i} text={p} />
            ))}
          </div>
          <TechDetail>
            {t.technical.map((p, i) => (
              <P key={i} text={p} />
            ))}
            <FileList files={t.files} />
          </TechDetail>
          {t.module && (
            <p className="mt-3 text-sm">
              <Link href={`/document/modules/${t.module}`} className="font-medium text-[#2f4a85] underline underline-offset-2">
                Full module page
              </Link>
            </p>
          )}
        </Section>
      ))}

      <Section
        id="data-model"
        title="The data model"
        intro={`The database has ${parsed.models.length} tables. Think of each as a spreadsheet tab: every row is one record (one customer, one quotation line), every column one piece of information. Tables link to each other, for example a quotation line links to its quotation. ${companyOwned} tables carry a company, which is how one installation keeps several companies apart. Pick a table to see its columns.`}
      >
        <DataModelExplorer groups={groups} enums={parsed.enums} />
        <TechDetail>
          <P text="Source: `prisma/schema.prisma`, snapshotted into `src/lib/document/data/schema.json` by `npx tsx scripts/document/build-schema.ts`. Re-run it after a schema change. The full annotated schema walkthrough is `docs/code/prisma/schema.prisma.md`." />
        </TechDetail>
      </Section>
    </>
  );
}
