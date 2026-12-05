/**
 * Tokeniser for documentation prose. Recognises {{id}}, {{id|label}} glossary
 * markers and `code` spans; everything else is literal text. Pure, so the
 * renderer (components/document/rich-text.tsx) and the content tests share it.
 */
export type Token =
  | { kind: "text"; value: string }
  | { kind: "code"; value: string }
  | { kind: "term"; id: string; label: string };

const PATTERN = /\{\{([^}|]+)(?:\|([^}]+))?\}\}|`([^`]+)`/g;

export function tokenize(input: string): Token[] {
  const out: Token[] = [];
  let last = 0;
  for (const m of input.matchAll(PATTERN)) {
    const at = m.index ?? 0;
    if (at > last) out.push({ kind: "text", value: input.slice(last, at) });
    if (m[3] !== undefined) out.push({ kind: "code", value: m[3] });
    else out.push({ kind: "term", id: m[1].trim(), label: (m[2] ?? m[1].replace(/-/g, " ")).trim() });
    last = at + m[0].length;
  }
  if (last < input.length) out.push({ kind: "text", value: input.slice(last) });
  return out;
}

/** Glossary ids referenced by a piece of prose. */
export function termIds(input: string): string[] {
  return tokenize(input).flatMap((t) => (t.kind === "term" ? [t.id] : []));
}

/** Prose with markers removed, for plain-text uses such as search and metadata. */
export function plainText(input: string): string {
  return tokenize(input)
    .map((t) => (t.kind === "term" ? t.label : t.value))
    .join("");
}
