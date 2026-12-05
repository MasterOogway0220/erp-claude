"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Copy } from "lucide-react";
import { useInvalidate } from "@/hooks/use-api-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { loginPathFor } from "@/lib/platform/login-link";

interface Access {
  id: string;
  loginSlug: string | null;
  customDomain: string | null;
}

async function patchAccess(id: string, body: Record<string, unknown>): Promise<string | null> {
  try {
    const res = await fetch(`/api/superadmin/companies/${id}/access`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) return null;
    const data = await res.json().catch(() => ({}));
    return data.error ?? "Could not save.";
  } catch {
    return "Could not reach the server. Try again.";
  }
}

function CopyLine({ value }: { value: string }) {
  return (
    <span className="flex items-center gap-2">
      <code className="truncate rounded-sm bg-muted px-2 py-1 font-mono text-xs">{value}</code>
      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7 shrink-0"
        aria-label="Copy link"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            toast.success("Copied");
          } catch {
            toast.error("Could not copy. Select the text instead.");
          }
        }}
      >
        <Copy className="h-3.5 w-3.5" />
      </Button>
    </span>
  );
}

function EditAccessDialog({ company, onOpenChange }: { company: Access; onOpenChange: (open: boolean) => void }) {
  const invalidate = useInvalidate();
  const [slug, setSlug] = useState(company.loginSlug ?? "");
  const [domain, setDomain] = useState(company.customDomain ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setError(null);
    setSaving(true);
    const problem = await patchAccess(company.id, {
      loginSlug: slug.trim() === "" ? null : slug.trim(),
      customDomain: domain.trim() === "" ? null : domain.trim(),
    });
    setSaving(false);
    if (problem) {
      setError(problem);
      return;
    }
    invalidate(["superadmin"]);
    toast.success("Login access saved");
    onOpenChange(false);
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit login access</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="access-slug">Login link</Label>
            <div className="flex items-center gap-1 text-sm">
              <span className="shrink-0 text-muted-foreground">/c/</span>
              <Input
                id="access-slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase())}
                placeholder="acme-tubes"
              />
              <span className="shrink-0 text-muted-foreground">/login</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Lower-case letters, digits and hyphens. Changing it breaks the old link. Empty removes the link and the
              domain.
            </p>
          </div>
          <div className="space-y-1">
            <Label htmlFor="access-domain">Custom domain (optional)</Label>
            <Input
              id="access-domain"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="erp.acme.com"
            />
            <p className="text-xs text-muted-foreground">
              The company points this domain at the app (a CNAME record), and the domain is added to the Vercel
              project. Its /login then shows this company&apos;s sign-in page.
            </p>
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? "Saving" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * The console's "Login access" section: the company's own sign-in link (and
 * custom domain), with copy buttons. Only the company's users can sign in
 * through it. Companies created before links existed (NPipe) have none and
 * keep using the shared /login; the operator can generate one here.
 */
export function LoginAccessSection({ company, loading }: { company: Access | undefined; loading: boolean }) {
  const invalidate = useInvalidate();
  const [editing, setEditing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const origin = typeof window === "undefined" ? "" : window.location.origin;

  const generate = async () => {
    if (!company) return;
    setGenerating(true);
    const problem = await patchAccess(company.id, { loginSlug: "generate" });
    setGenerating(false);
    if (problem) toast.error(problem);
    else {
      invalidate(["superadmin"]);
      toast.success("Login link created");
    }
  };

  return (
    <section className="rounded-md border">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h3 className="text-sm font-semibold">Login access</h3>
        {company && (
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
            Edit
          </Button>
        )}
      </div>
      {loading || !company ? (
        <div className="p-4">
          <Skeleton className="h-10 w-full" />
        </div>
      ) : company.loginSlug ? (
        <dl className="grid gap-4 p-4 text-sm sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">Company login link</dt>
            <dd className="mt-1">
              <CopyLine value={`${origin}${loginPathFor(company.loginSlug)}`} />
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">Custom domain</dt>
            <dd className="mt-1">
              {company.customDomain ? (
                <CopyLine value={`https://${company.customDomain}/login`} />
              ) : (
                <span className="text-muted-foreground">None</span>
              )}
            </dd>
          </div>
          <p className="text-xs text-muted-foreground sm:col-span-2">
            Only this company&apos;s users can sign in through these. The shared /login page still works for everyone.
          </p>
        </dl>
      ) : (
        <div className="flex flex-col gap-3 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p className="text-muted-foreground">No login link. This company signs in on the shared /login page.</p>
          <Button size="sm" onClick={generate} disabled={generating}>
            {generating ? "Creating" : "Create login link"}
          </Button>
        </div>
      )}
      {company && editing && <EditAccessDialog company={company} onOpenChange={setEditing} />}
    </section>
  );
}
