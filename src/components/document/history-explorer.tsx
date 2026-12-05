"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronRight, Search } from "lucide-react";
import { useMemo, useState } from "react";

export interface HistCommit {
  sha: string;
  date: string;
  author: string;
  subject: string;
  add: number;
  del: number;
  fileCount: number;
  modules: string[];
  kind: string;
}

export interface HistMilestone {
  id: string;
  title: string;
  summary: string[];
  highlights: string[];
  auto: boolean;
  from: string;
  to: string;
  add: number;
  del: number;
  modules: string[];
  commits: HistCommit[];
}

interface CommitDetail {
  body: string;
  files: { path: string; add: number | null; del: number | null }[];
  fileCount: number;
}

const KINDS: { id: string; label: string }[] = [
  { id: "all", label: "All changes" },
  { id: "feat", label: "New features" },
  { id: "fix", label: "Fixes" },
  { id: "other", label: "Everything else" },
];

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const fmtNum = (n: number) => n.toLocaleString("en-IN");

function matchesKind(c: HistCommit, kind: string) {
  if (kind === "all") return true;
  if (kind === "feat" || kind === "fix") return c.kind === kind;
  return c.kind !== "feat" && c.kind !== "fix";
}

/**
 * Interactive timeline: milestones (with written summaries) that open into
 * their commits, which open into message and files. Filters by module, kind
 * of change and free text. Commit detail is fetched per commit on demand.
 */
export function HistoryExplorer({ milestones, moduleTitles }: { milestones: HistMilestone[]; moduleTitles: Record<string, string> }) {
  const [module, setModule] = useState("all");
  const [kind, setKind] = useState("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Set<string>>(() => new Set());

  const q = query.trim().toLowerCase();
  const filtering = module !== "all" || kind !== "all" || q !== "";

  const view = useMemo(
    () =>
      milestones
        .map((m) => ({
          m,
          commits: m.commits.filter(
            (c) =>
              (module === "all" || c.modules.includes(module)) &&
              matchesKind(c, kind) &&
              (q === "" || c.subject.toLowerCase().includes(q) || c.sha.startsWith(q)),
          ),
        }))
        .filter((v) => !filtering || v.commits.length > 0),
    [milestones, module, kind, q, filtering],
  );

  const shown = view.reduce((s, v) => s + v.commits.length, 0);
  const total = milestones.reduce((s, m) => s + m.commits.length, 0);
  const max = Math.max(...milestones.map((m) => m.commits.length));
  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div>
      {/* Overview strip: one bar per milestone, height = commits. */}
      <div className="mb-8">
        <p className="mb-2 text-sm text-[#5b5e66]">Each bar is one phase of work; taller bars had more changes. Select a bar to jump to it.</p>
        <ol className="flex h-28 items-end gap-1 border-b border-[#cfcdc5]" aria-label="Phases by number of changes">
          {milestones.map((m, i) => (
            <li key={m.id} className="flex h-full flex-1 items-end">
              <a
                href={`#ms-${m.id}`}
                onClick={() => setOpen((p) => new Set(p).add(m.id))}
                title={`${i + 1}. ${m.title}: ${m.commits.length} changes`}
                aria-label={`${i + 1}. ${m.title}, ${m.commits.length} changes`}
                className={"block w-full rounded-t-sm focus-visible:outline-2 focus-visible:outline-[#4e6cad] " + (m.auto ? "bg-[#b9b7af] hover:bg-[#8f8d86]" : "bg-[#8e9fc8] hover:bg-[#4e6cad]")}
                style={{ height: `${Math.max(6, (m.commits.length / max) * 100)}%` }}
              />
            </li>
          ))}
        </ol>
        <div className="mt-1 flex justify-between text-xs text-[#77797f]">
          <span>{fmtDate(milestones[0].from)}</span>
          <span>{fmtDate(milestones[milestones.length - 1].to)}</span>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Area of the system</span>
          <select value={module} onChange={(e) => setModule(e.target.value)} className="w-full rounded border border-[#c9c7bf] bg-[#fbfaf7] px-2 py-1.5">
            <option value="all">Every area</option>
            {Object.entries(moduleTitles).map(([slug, title]) => (
              <option key={slug} value={slug}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Kind of change</span>
          <select value={kind} onChange={(e) => setKind(e.target.value)} className="w-full rounded border border-[#c9c7bf] bg-[#fbfaf7] px-2 py-1.5">
            {KINDS.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Search change titles</span>
          <span className="relative block">
            <Search className="pointer-events-none absolute left-2 top-1/2 size-4 -translate-y-1/2 text-[#77797f]" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. invoice, MTC, a1b2c3d"
              className="w-full rounded border border-[#c9c7bf] bg-[#fbfaf7] py-1.5 pl-8 pr-2"
            />
          </span>
        </label>
      </div>
      <p className="mb-6 text-sm text-[#5b5e66]" aria-live="polite">
        {filtering ? `Showing ${fmtNum(shown)} of ${fmtNum(total)} changes in ${view.length} phases.` : `${fmtNum(total)} changes in ${milestones.length} phases.`}
      </p>

      {view.length === 0 && <p className="rounded border border-[#dcdad2] bg-[#fbfaf7] p-4 text-sm">No changes match these filters.</p>}

      <ol className="space-y-6">
        {view.map(({ m, commits }) => {
          const index = milestones.indexOf(m) + 1;
          const isOpen = open.has(m.id) || (filtering && q !== "");
          return (
            <li key={m.id} id={`ms-${m.id}`} className="scroll-mt-20 rounded border border-[#dcdad2] bg-[#fbfaf7]">
              <div className="p-4 sm:p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#77797f]">
                  Phase {index} · {fmtDate(m.from)} to {fmtDate(m.to)}
                </p>
                <h3 className="mt-1 text-lg font-semibold tracking-tight">{m.title}</h3>
                <p className="mt-1 text-sm text-[#5b5e66]">
                  {m.commits.length} changes · <span className="text-[#2d6a3e]">+{fmtNum(m.add)}</span> <span className="text-[#a3262a]">-{fmtNum(m.del)}</span> lines
                </p>
                {m.auto ? (
                  <p className="mt-3 text-sm italic text-[#5b5e66]">
                    No written summary yet. These are the newest changes; a summary is added when this phase is written up.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2 leading-relaxed">
                    {m.summary.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                )}
                {m.highlights.length > 0 && (
                  <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
                    {m.highlights.map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                )}
                {m.modules.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Areas touched">
                    {m.modules.map((s) => (
                      <li key={s}>
                        <button
                          type="button"
                          onClick={() => setModule(s)}
                          className={"rounded border px-1.5 py-0.5 text-xs " + (module === s ? "border-[#4e6cad] bg-[#e8ecf5]" : "border-[#dcdad2] hover:border-[#4e6cad]")}
                        >
                          {moduleTitles[s] ?? s}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`ms-list-${m.id}`}
                  onClick={() => toggle(m.id)}
                  className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-[#2f4a85] focus-visible:outline-2 focus-visible:outline-[#4e6cad]"
                >
                  {isOpen ? <ChevronDown className="size-4" aria-hidden /> : <ChevronRight className="size-4" aria-hidden />}
                  {isOpen ? "Hide" : "Show"} {filtering ? `${commits.length} matching` : commits.length} changes
                </button>
              </div>
              {isOpen && (
                <ol id={`ms-list-${m.id}`} className="divide-y divide-[#e4e2da] border-t border-[#dcdad2]">
                  {commits.map((c) => (
                    <CommitRow key={c.sha} c={c} moduleTitles={moduleTitles} />
                  ))}
                </ol>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function CommitRow({ c, moduleTitles }: { c: HistCommit; moduleTitles: Record<string, string> }) {
  const [open, setOpen] = useState(false);
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-[#f1f0eb] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#4e6cad] sm:px-5"
      >
        {open ? <ChevronDown className="mt-0.5 size-4 shrink-0 text-[#77797f]" aria-hidden /> : <ChevronRight className="mt-0.5 size-4 shrink-0 text-[#77797f]" aria-hidden />}
        <span className="min-w-0 flex-1">
          <span className="block break-words text-sm">{c.subject}</span>
          <span className="mt-0.5 block text-xs text-[#77797f]">
            <span className="font-mono">{c.sha.slice(0, 7)}</span> · {fmtDate(c.date)} · {c.author} · {c.fileCount} files ·{" "}
            <span className="text-[#2d6a3e]">+{fmtNum(c.add)}</span> <span className="text-[#a3262a]">-{fmtNum(c.del)}</span>
          </span>
        </span>
      </button>
      {open && <CommitDetailPanel c={c} moduleTitles={moduleTitles} />}
    </li>
  );
}

function CommitDetailPanel({ c, moduleTitles }: { c: HistCommit; moduleTitles: Record<string, string> }) {
  const { data, isLoading, isError } = useQuery<CommitDetail>({
    queryKey: ["document-commit", c.sha],
    queryFn: async () => {
      const res = await fetch(`/api/document/commits/${c.sha}`);
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    },
    staleTime: Infinity,
  });

  return (
    <div className="bg-[#f1f0eb] px-4 pb-4 pt-1 sm:px-5 sm:pl-12">
      {c.modules.length > 0 && <p className="mb-2 text-xs text-[#5b5e66]">Areas: {c.modules.map((s) => moduleTitles[s] ?? s).join(", ")}</p>}
      {isLoading && (
        <div className="space-y-2" aria-label="Loading change details">
          <div className="h-3 w-3/4 animate-pulse rounded bg-[#dedcd4]" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-[#dedcd4]" />
          <div className="h-3 w-2/3 animate-pulse rounded bg-[#dedcd4]" />
        </div>
      )}
      {isError && <p className="text-sm text-[#a3262a]">Could not load this change. Refresh the page and try again.</p>}
      {data && (
        <>
          {data.body ? (
            <pre className="mb-3 whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-[#2c2e33]">{data.body}</pre>
          ) : (
            <p className="mb-3 text-sm italic text-[#5b5e66]">No description beyond the title.</p>
          )}
          {data.files.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <caption className="sr-only">Files changed</caption>
                <thead>
                  <tr className="text-left text-[#5b5e66]">
                    <th scope="col" className="py-1 pr-3 font-medium">File</th>
                    <th scope="col" className="py-1 pr-2 text-right font-medium">Added</th>
                    <th scope="col" className="py-1 text-right font-medium">Removed</th>
                  </tr>
                </thead>
                <tbody>
                  {data.files.map((f) => (
                    <tr key={f.path} className="border-t border-[#e0ded6]">
                      <td className="break-all py-1 pr-3 font-mono">{f.path}</td>
                      <td className="py-1 pr-2 text-right text-[#2d6a3e]">{f.add ?? "bin"}</td>
                      <td className="py-1 text-right text-[#a3262a]">{f.del ?? "bin"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {data.fileCount > data.files.length && (
                <p className="mt-2 text-xs text-[#5b5e66]">Showing the {data.files.length} largest of {data.fileCount} files.</p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
