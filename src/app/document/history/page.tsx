import { PageHead, Section, TechDetail } from "@/components/document/blocks";
import { HistoryExplorer, type HistMilestone } from "@/components/document/history-explorer";
import { P } from "@/components/document/rich-text";
import { docsAuthed } from "@/lib/document/gate";
import { modules } from "@/lib/document/content";
import { historyMeta, historyMilestones } from "@/lib/document/history-data";

export const metadata = { title: "Development history" };

const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "unknown");

export default async function HistoryPage() {
  if (!(await docsAuthed())) return null;
  const meta = historyMeta();

  // Only headline fields go to the browser; bodies and file lists load per commit.
  const milestones: HistMilestone[] = historyMilestones().map((m) => ({
    id: m.id,
    title: m.title,
    summary: m.summary,
    highlights: m.highlights,
    auto: m.auto,
    from: m.from,
    to: m.to,
    add: m.add,
    del: m.del,
    modules: m.modules,
    commits: m.commits.map((c) => ({
      sha: c.sha,
      date: c.date,
      author: c.author,
      subject: c.subject,
      add: c.add,
      del: c.del,
      fileCount: c.fileCount,
      modules: c.modules,
      kind: c.kind,
    })),
  }));
  const moduleTitles = Object.fromEntries(modules.map((m) => [m.slug, m.title]));

  return (
    <>
      <PageHead
        eyebrow="History"
        title="How the system was built"
        lead={`Every change made to the ERP since the first day, ${fmt(meta.first)}, to ${fmt(meta.last)}: ${meta.total.toLocaleString("en-IN")} changes grouped into phases. Each phase has a plain summary; open it to see the individual changes, and open a change to see its full description and the files it touched.`}
      />
      <Section id="timeline" title="Timeline">
        <HistoryExplorer milestones={milestones} moduleTitles={moduleTitles} />
      </Section>
      <Section id="about" title="About this page">
        <div className="max-w-3xl space-y-3 leading-relaxed">
          <P text="A change (a commit) is one saved step in the code's history, with a short title written by the developer. Lines added and removed show the size of the change. Generated files, such as the code graph and the package lock file, are left out of the counts so they do not drown out real work." />
        </div>
        <TechDetail>
          <P text={`Snapshot of \`${meta.head.slice(0, 10)}\`, taken ${fmt(meta.generatedAt)}. Refresh with \`npx tsx scripts/document/build-history.ts master\` from a full clone and commit \`src/lib/document/data/history.json\`. Phase summaries live in \`src/lib/document/data/milestones.ts\`; newer changes appear as "Work from <date>" until a phase is written for them.`} />
        </TechDetail>
      </Section>
    </>
  );
}
