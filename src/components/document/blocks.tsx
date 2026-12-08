import { ChevronRight } from "lucide-react";
import { Rich } from "./rich-text";

/** Page title block: small label, heading, plain-language lead. */
export function PageHead({ eyebrow, title, lead }: { eyebrow?: string; title: string; lead?: string }) {
  return (
    <header className="mb-10 max-w-3xl">
      {eyebrow && <p className="mb-2 text-sm font-medium text-[#4e6cad]">{eyebrow}</p>}
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      {lead && (
        <p className="mt-4 text-lg leading-relaxed text-[#3a3c42]">
          <Rich text={lead} />
        </p>
      )}
    </header>
  );
}

/** A titled section with an anchor id. */
export function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="mb-14 max-w-4xl scroll-mt-20">
      <h2 id={`${id}-h`} className="mb-2 text-xl font-semibold tracking-tight sm:text-2xl">
        {title}
      </h2>
      {intro && (
        <p className="mb-5 max-w-3xl leading-relaxed text-[#4a4c52]">
          <Rich text={intro} />
        </p>
      )}
      {children}
    </section>
  );
}

/**
 * "Show technical detail" disclosure. Native <details>, so it is keyboard
 * and screen-reader accessible with no script.
 */
export function TechDetail({ children, label = "Show technical detail" }: { children: React.ReactNode; label?: string }) {
  return (
    <details className="group mt-3 rounded border border-[#dcdad2] bg-[#fbfaf7]">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#2f4a85] focus-visible:outline-2 focus-visible:outline-[#4e6cad] [&::-webkit-details-marker]:hidden">
        <ChevronRight className="size-4 transition-transform group-open:rotate-90" aria-hidden />
        {label}
      </summary>
      <div className="space-y-2 border-t border-[#dcdad2] px-3 py-3 text-sm leading-relaxed text-[#2c2e33]">{children}</div>
    </details>
  );
}

/** A titled section folded shut by default (native <details>, anchor id kept). */
export function Fold({ id, title, intro, children }: { id: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <details id={id} className="group mb-3 max-w-4xl scroll-mt-20 rounded border border-[#dcdad2] bg-[#fbfaf7]">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 font-semibold focus-visible:outline-2 focus-visible:outline-[#4e6cad] [&::-webkit-details-marker]:hidden">
        <ChevronRight className="size-4 text-[#4e6cad] transition-transform group-open:rotate-90" aria-hidden />
        {title}
      </summary>
      <div className="border-t border-[#dcdad2] px-4 py-4">
        {intro && (
          <p className="mb-4 max-w-3xl text-sm leading-relaxed text-[#4a4c52]">
            <Rich text={intro} />
          </p>
        )}
        {children}
      </div>
    </details>
  );
}

/** Repository paths, monospace. */
export function FileList({ files }: { files: string[] }) {
  if (!files.length) return null;
  return (
    <ul className="flex flex-wrap gap-1.5 pt-1">
      {files.map((f) => (
        <li key={f} className="rounded bg-[#ecebe5] px-1.5 py-0.5 font-mono text-xs text-[#3a3c42]">
          {f}
        </li>
      ))}
    </ul>
  );
}
