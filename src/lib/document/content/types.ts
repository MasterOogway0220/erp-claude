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
