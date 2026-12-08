import type { DesignDiagram as Diagram, DesignKind } from "@/lib/document/content/types";
import { ArchitectureDiagram, type ArchNode } from "./architecture-diagram";
import { FileList, TechDetail } from "./blocks";
import { P } from "./rich-text";

/** Muted tones from the site palette: kinds must be told apart, not shout. */
export const KIND_TAG: Record<DesignKind, { text: string; className: string }> = {
  person: { text: "Person", className: "bg-[#efe6d6] text-[#6b4f1d]" },
  screen: { text: "Screen", className: "bg-[#e3e9f4] text-[#2f4a85]" },
  api: { text: "API route", className: "bg-[#e2efe9] text-[#2c5e48]" },
  logic: { text: "Logic", className: "bg-[#ece6f1] text-[#57406e]" },
  data: { text: "Table", className: "bg-[#f3e4e1] text-[#7a3a2e]" },
  module: { text: "Other module", className: "bg-[#ecebe5] text-[#3a3c42]" },
  output: { text: "Output", className: "bg-[#f1ecd9] text-[#5f5416]" },
  external: { text: "Outside service", className: "bg-[#e5ecee] text-[#2f5560]" },
};

/** One module diagram (high- or low-level): content to clickable boxes. */
export function DesignDiagram({ diagram, initial }: { diagram: Diagram; initial?: string }) {
  const nodes: ArchNode[] = diagram.nodes.map((n) => ({
    id: n.id,
    label: n.label,
    sub: n.sub,
    col: n.col,
    row: n.row,
    tag: KIND_TAG[n.kind],
    body: (
      <div className="space-y-2">
        <P text={n.plain} className="leading-relaxed" />
        {(n.technical || n.files?.length) && (
          <TechDetail>
            {n.technical && <P text={n.technical} />}
            {n.files && <FileList files={n.files} />}
          </TechDetail>
        )}
      </div>
    ),
  }));
  return <ArchitectureDiagram nodes={nodes} edges={diagram.edges} initial={initial ?? diagram.nodes[0]?.id} />;
}

/** Colour key for the box tags actually used in a diagram. */
export function KindLegend({ kinds }: { kinds: DesignKind[] }) {
  return (
    <ul className="mb-4 flex flex-wrap gap-2" aria-label="Box types">
      {[...new Set(kinds)].map((k) => (
        <li key={k} className={"rounded px-1.5 py-px text-xs font-medium " + KIND_TAG[k].className}>
          {KIND_TAG[k].text}
        </li>
      ))}
    </ul>
  );
}
