/**
 * Shapes for the hand-written documentation content under /document.
 *
 * Prose fields are plain strings with two inline markers, rendered by
 * src/components/document/rich-text.tsx:
 *   {{MTC}}              -> glossary term (id from glossary.ts), shown as the id
 *   {{heat|heat number}} -> glossary term "heat", shown as "heat number"
 *   `code`               -> inline code
 * Nothing else is interpreted (no HTML, no markdown links).
 */

export type Prose = string;

export interface Screen {
  /** Name as it appears in the ERP sidebar or page heading. */
  name: string;
  /** URL path inside the ERP, e.g. "/quotations/create". */
  path: string;
  what: Prose;
}

export interface FlowStep {
  title: string;
  plain: Prose;
  /** Optional technical note revealed by "Show technical detail". */
  technical?: Prose;
}

export interface DataItem {
  /** Prisma model name, e.g. "Quotation". */
  model: string;
  plain: Prose;
}

export interface Rule {
  plain: Prose;
  technical?: Prose;
}

export interface Connection {
  /** slug of another ModuleDoc, or "system" / "system-deep". */
  slug: string;
  how: Prose;
}

export interface TechSection {
  heading: string;
  body: Prose[];
  /** Repository paths worth opening, e.g. "src/lib/rbac.ts". */
  files?: string[];
}

export type ModuleGroup =
  | "Foundation"
  | "Selling"
  | "Buying and stock"
  | "Quality"
  | "Money and reporting"
  | "Platform";

export interface ModuleDoc {
  slug: string;
  title: string;
  group: ModuleGroup;
  /** One sentence, plain language, shown on cards and in the index. */
  summary: Prose;
  /** Two to four short paragraphs: what this is for in business terms. */
  purpose: Prose[];
  /** Who in the company uses it. */
  whoUsesIt: Prose;
  screens: Screen[];
  /** The step-by-step flow a user goes through. */
  flow: FlowStep[];
  data: DataItem[];
  rules: Rule[];
  connections: Connection[];
  /** Honest known gaps or limitations, plain language. */
  gaps?: Prose[];
  technical: TechSection[];
}

/** What a box in a module diagram stands for; drives its colour tag. */
export type DesignKind = "person" | "screen" | "api" | "logic" | "data" | "module" | "output" | "external";

export interface DesignNode {
  /** Unique within its diagram. */
  id: string;
  /** Short box title, e.g. "Quotation editor" or "POST /api/quotations". */
  label: string;
  /** One line under the title. */
  sub: string;
  kind: DesignKind;
  /** Grid position, 0-based. Diagrams are at most 5 columns wide. */
  col: number;
  row: number;
  /** What this part does, plain language. Shown when the box is clicked. */
  plain: Prose;
  technical?: Prose;
  /** Repository paths behind this box. */
  files?: string[];
}

export interface DesignEdge {
  from: string;
  to: string;
  /** Verb phrase, e.g. "saves", "reads rates from". */
  label: string;
}

export interface DesignDiagram {
  nodes: DesignNode[];
  edges: DesignEdge[];
}

/**
 * One named change to a module: a branch on its timeline. The first theme is
 * the trunk (how the module was first built). Commits are hash prefixes from
 * src/lib/document/data/history.json; commits no theme claims still appear,
 * on "not yet grouped" branches.
 */
export interface ChangeTheme {
  id: string;
  title: string;
  /** Two or three plain sentences: what changed and why. */
  summary: Prose;
  /** Hash prefixes (10 chars) of the commits in this change. */
  commits: string[];
}

export interface ModuleDesign {
  slug: string;
  /** Who uses it and what goes in and out: the module from the outside. */
  hld: DesignDiagram;
  /** Screens, API routes, library code and tables: the module from the inside. */
  lld: DesignDiagram;
  themes: ChangeTheme[];
}

export interface GlossaryEntry {
  /** Lookup key used in {{id}} markers. Case-sensitive. */
  id: string;
  term: string;
  /** One or two plain sentences. */
  short: Prose;
  /** Optional longer explanation for the glossary page. */
  long?: Prose;
  category: "Piping" | "Trade documents" | "Quality" | "Accounting and tax" | "Software";
}
