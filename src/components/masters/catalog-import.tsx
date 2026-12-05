"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { Download, Upload, Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TEMPLATES, type CatalogKind } from "@/lib/masters/catalog-templates";

interface Problem {
  row: number;
  message: string;
}

/**
 * "Download template" and "Upload Excel" for a company's own catalog masters.
 * Pages render it only when the active company keeps its own catalog
 * (`useActiveCompany().company?.ownCatalog`), so the shared catalog's pages
 * (NPipe) are unchanged. The server enforces the same rule.
 */
export function CatalogImport({ kinds }: { kinds: CatalogKind[] }) {
  const queryClient = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<CatalogKind>(kinds[0]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problems, setProblems] = useState<Problem[] | null>(null);
  const [summary, setSummary] = useState<string | null>(null);

  const upload = async (file: File) => {
    setBusy(true);
    setProblems(null);
    setSummary(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`/api/masters/catalog-import/${kind}`, { method: "POST", body: form });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSummary(body.error ?? "Import failed. Nothing was saved.");
        setProblems(Array.isArray(body.problems) ? body.problems : null);
        return;
      }
      const label = TEMPLATES[kind].label.toLowerCase();
      toast.success(`Imported ${body.created} ${label}${body.skipped ? `, ${body.skipped} already in your list` : ""}`);
      // Every master list query refetches; cheap, and the keys differ per page.
      queryClient.invalidateQueries();
      setOpen(false);
    } catch {
      setSummary("Could not reach the server. Try again.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Upload className="mr-2 h-4 w-4" />
        Import from Excel
      </Button>
      <Dialog open={open} onOpenChange={(o) => !busy && setOpen(o)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Import from Excel</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 text-sm">
            {kinds.length > 1 && (
              <Select value={kind} onValueChange={(v) => v && setKind(v as CatalogKind)}>
                <SelectTrigger aria-label="Which list">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {kinds.map((k) => (
                    <SelectItem key={k} value={k}>
                      {TEMPLATES[k].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
              <li>Download the template for {TEMPLATES[kind].label.toLowerCase()}.</li>
              <li>Fill one record per row. Keep the first row exactly as it is.</li>
              <li>Upload it. Rows already in your list are skipped.</li>
            </ol>
            <p className="text-xs text-muted-foreground">
              Columns: {TEMPLATES[kind].columns.map((c) => c.header + (c.required ? " *" : "")).join(", ")}
            </p>
            {summary && (
              <div role="alert" className="space-y-2 rounded-md border border-destructive/30 bg-destructive/5 p-3">
                <p className="font-medium text-destructive">{summary}</p>
                {problems && (
                  <ul className="max-h-48 space-y-1 overflow-y-auto text-xs">
                    {problems.map((p, i) => (
                      <li key={i}>
                        <span className="font-mono">Row {p.row}:</span> {p.message}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            <input
              ref={input}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) upload(f);
              }}
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" asChild>
              <a href={`/api/masters/catalog-import/${kind}`} download>
                <Download className="mr-2 h-4 w-4" />
                Download template
              </a>
            </Button>
            <Button onClick={() => input.current?.click()} disabled={busy}>
              {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
              Upload file
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
