"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import type { SchemaEnum, SchemaModel } from "@/lib/document/schema-parse";

export interface ModelGroupView {
  title: string;
  models: SchemaModel[];
}

const TYPE_WORDS: Record<string, string> = {
  String: "text",
  Int: "whole number",
  Float: "number",
  Decimal: "exact number (money, weights)",
  Boolean: "yes / no",
  DateTime: "date and time",
  Json: "structured data",
  Bytes: "file contents",
};

/**
 * Browse the database tables by business area. Pick a table to see its
 * columns in plain words: what kind of value, whether it is required, and
 * which other table it links to. Links jump to that table.
 */
export function DataModelExplorer({ groups, enums }: { groups: ModelGroupView[]; enums: SchemaEnum[] }) {
  const [selected, setSelected] = useState(groups[0]?.models[0]?.name ?? "");
  const [query, setQuery] = useState("");
  const enumByName = useMemo(() => new Map(enums.map((e) => [e.name, e.values])), [enums]);
  const all = useMemo(() => groups.flatMap((g) => g.models), [groups]);
  const model = all.find((m) => m.name === selected);
  const q = query.trim().toLowerCase();

  return (
    <div className="grid gap-5 md:grid-cols-[16rem_1fr]">
      <div>
        <label className="relative mb-3 block">
          <span className="sr-only">Find a table</span>
          <Search className="pointer-events-none absolute left-2 top-1/2 size-4 -translate-y-1/2 text-[#77797f]" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a table"
            className="w-full rounded border border-[#c9c7bf] bg-[#fbfaf7] py-1.5 pl-8 pr-2 text-sm"
          />
        </label>
        <div className="max-h-[28rem] space-y-4 overflow-y-auto rounded border border-[#dcdad2] bg-[#fbfaf7] p-3">
          {groups.map((g) => {
            const items = g.models.filter((m) => !q || m.name.toLowerCase().includes(q));
            if (!items.length) return null;
            return (
              <div key={g.title}>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[#77797f]">{g.title}</p>
                <ul>
                  {items.map((m) => (
                    <li key={m.name}>
                      <button
                        type="button"
                        aria-pressed={m.name === selected}
                        onClick={() => setSelected(m.name)}
                        className={
                          "w-full rounded px-2 py-1 text-left font-mono text-xs focus-visible:outline-2 focus-visible:outline-[#4e6cad] " +
                          (m.name === selected ? "bg-[#e8ecf5] font-semibold text-[#2f4a85]" : "hover:bg-[#ecebe5]")
                        }
                      >
                        {m.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>

      {model ? (
        <div className="min-w-0 rounded border border-[#dcdad2] bg-[#fbfaf7] p-4" aria-live="polite">
          <h3 className="font-mono text-base font-semibold">{model.name}</h3>
          <p className="mb-3 mt-1 text-sm text-[#5b5e66]">
            {model.fields.filter((f) => !f.relation).length} columns, {model.fields.filter((f) => f.relation).length} links to other tables.{" "}
            {model.companyOwned ? "Each row belongs to one company." : "Not tied to a single company."}
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#dcdad2] text-left text-xs text-[#5b5e66]">
                  <th scope="col" className="py-1.5 pr-3 font-medium">Field</th>
                  <th scope="col" className="py-1.5 pr-3 font-medium">Holds</th>
                  <th scope="col" className="py-1.5 font-medium">Required</th>
                </tr>
              </thead>
              <tbody>
                {model.fields.map((f) => {
                  const values = f.enumType ? enumByName.get(f.type) : undefined;
                  return (
                    <tr key={f.name} className="border-b border-[#ecebe5] align-top">
                      <td className="py-1.5 pr-3 font-mono text-xs">{f.name}</td>
                      <td className="py-1.5 pr-3 text-xs">
                        {f.relation ? (
                          <button type="button" onClick={() => setSelected(f.type)} className="text-[#2f4a85] underline underline-offset-2">
                            {f.list ? `many ${f.type}` : `one ${f.type}`}
                          </button>
                        ) : values ? (
                          <span>
                            one of: <span className="font-mono">{values.slice(0, 8).join(", ")}{values.length > 8 ? `, and ${values.length - 8} more` : ""}</span>
                          </span>
                        ) : (
                          <span>
                            {f.id ? "unique id" : TYPE_WORDS[f.type] ?? f.type}
                            {f.list ? " (list)" : ""}
                          </span>
                        )}
                      </td>
                      <td className="py-1.5 text-xs">{f.relation && f.list ? "" : f.optional ? "no" : "yes"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <p className="text-sm text-[#5b5e66]">Pick a table on the left.</p>
      )}
    </div>
  );
}
