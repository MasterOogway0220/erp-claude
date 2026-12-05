import { Fragment } from "react";
import { glossaryById } from "@/lib/document/content";
import { plainText, tokenize } from "@/lib/document/rich";
import { Term } from "./term";

/**
 * Renders documentation prose: plain text, `code` spans and {{glossary}}
 * terms. Server component: definitions are looked up here and handed to the
 * client <Term> one at a time. An unknown id renders as its label.
 */
export function Rich({ text }: { text: string }) {
  return (
    <>
      {tokenize(text).map((t, i) => {
        if (t.kind === "text") return <Fragment key={i}>{t.value}</Fragment>;
        if (t.kind === "code")
          return (
            <code key={i} className="rounded bg-[#ecebe5] px-1 py-px font-mono text-[0.88em]">
              {t.value}
            </code>
          );
        const entry = glossaryById.get(t.id);
        if (!entry) return <Fragment key={i}>{t.label}</Fragment>;
        return <Term key={i} label={t.label} term={entry.term} definition={plainText(entry.short)} />;
      })}
    </>
  );
}

/** A paragraph of prose. */
export function P({ text, className }: { text: string; className?: string }) {
  return (
    <p className={className ?? "leading-relaxed"}>
      <Rich text={text} />
    </p>
  );
}
