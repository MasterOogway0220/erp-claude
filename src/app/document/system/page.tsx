import Link from "next/link";
import { ArchitectureDiagram } from "@/components/document/architecture-diagram";
import { FileList, PageHead, Section, TechDetail } from "@/components/document/blocks";
import { P } from "@/components/document/rich-text";
import { docsAuthed } from "@/lib/document/gate";
import { architectureEdges, architectureNodes, requestLifecycle } from "@/lib/document/content/system";

export const metadata = { title: "System design: the big picture" };

export default async function SystemPage() {
  if (!(await docsAuthed())) return null;

  const nodes = architectureNodes.map((n) => ({
    id: n.id,
    label: n.label,
    sub: n.sub,
    col: n.col,
    row: n.row,
    body: (
      <>
        <P text={n.plain} />
        <TechDetail>
          <P text={n.technical} />
          {n.files && <FileList files={n.files} />}
        </TechDetail>
      </>
    ),
  }));

  return (
    <>
      <PageHead
        eyebrow="System design"
        title="The big picture"
        lead="The ERP is a website. People open it in a browser, the application decides what they may see and do, and every record is kept in one {{database}}. Around that core sit email, printed documents, two daily scheduled jobs and a practice copy of the data."
      />

      <Section id="pieces" title="The pieces" intro="Select a box to see what it does. Lines show which pieces talk to each other; the selected piece's connections are highlighted.">
        <ArchitectureDiagram nodes={nodes} edges={architectureEdges} />
      </Section>

      <Section id="click" title="From a click to a saved record" intro="What happens, in order, when someone saves a quotation, an order or any other document.">
        <ol className="space-y-4">
          {requestLifecycle.map((s, i) => (
            <li key={s.title} className="grid grid-cols-[2rem_1fr] gap-3">
              <span className="flex size-8 items-center justify-center rounded-full border border-[#4e6cad] font-mono text-sm text-[#2f4a85]" aria-hidden>
                {i + 1}
              </span>
              <div>
                <h3 className="font-semibold">{s.title}</h3>
                <P text={s.plain} className="leading-relaxed text-[#2c2e33]" />
                <TechDetail>
                  <P text={s.technical} />
                </TechDetail>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="companies" title="One system, many companies">
        <div className="max-w-3xl space-y-3 leading-relaxed">
          <P text="The ERP is being sold as a service ({{SaaS}}). Each customer company is a {{tenant}}: its employees, customers, quotations and stock belong to it, and its people only see its records. NPS Piping (NPipe) was the first tenant." />
          <P text="Above the companies sits the platform operator, the {{super-admin}}. The operator has a separate console to add new companies, see how much each one uses the system, and open any company's screens to help them. Every time the operator enters a company, that company's {{audit-log}} records it." />
          <P text="Not finished yet: company separation still relies on each screen applying the company filter (a missing company now hides data rather than showing it), and a few lookup tables are still shared. The remaining hardening work is described on the deep-dive page." />
        </div>
        <p className="mt-4 text-sm">
          <Link href="/document/modules/super-admin" className="font-medium text-[#2f4a85] underline underline-offset-2">Super admin console</Link>
          {" · "}
          <Link href="/document/system/deep#scoping" className="font-medium text-[#2f4a85] underline underline-offset-2">Companies and access, in depth</Link>
        </p>
      </Section>

      <Section id="where" title="Where it runs">
        <div className="max-w-3xl space-y-3 leading-relaxed">
          <P text="The application is hosted on Vercel in its Mumbai region. A new version goes live automatically when changes are pushed to the main branch of the code repository. The database is a MariaDB server on Hostinger. They are separate services: if the database is unreachable, the application shows a clear &quot;database unavailable&quot; screen instead of failing silently." />
          <P text="There are no other servers to maintain. Files people upload are stored inside the database, and PDFs are drawn by the application itself." />
        </div>
        <TechDetail>
          <P text="Deploys: Vercel Git integration on `master`. Build: `prisma generate && next build`. Function limits for PDF and email routes are raised in `vercel.json`. Health: `GET /api/health`. DB-down handling: `src/lib/auth/db-down.ts`. Schema changes ship as SQL migrations applied with `prisma migrate deploy`, because Hostinger blocks the shadow database `migrate dev` needs." />
          <FileList files={["vercel.json", "src/app/api/health/route.ts", "src/lib/auth/db-down.ts", "prisma/migrations"]} />
        </TechDetail>
      </Section>

      <p className="max-w-3xl">
        Next:{" "}
        <Link href="/document/system/deep" className="font-semibold text-[#2f4a85] underline underline-offset-2">
          Under the hood
        </Link>{" "}
        covers logins, company scoping, numbering, files, PDFs, the sandbox and the full data model.
      </p>
    </>
  );
}
