"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { useInvalidate } from "@/hooks/use-api-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/**
 * The console's "Delete company" section. Deleting hides the company, stops
 * its sign-in links and blocks all its users; its records are kept so it can
 * be restored. The operator must type the company's name to confirm.
 */
export function DeleteCompanySection({ company }: { company: { id: string; companyName: string } }) {
  const router = useRouter();
  const invalidate = useInvalidate();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const matches = typed.trim() === company.companyName.trim();

  const remove = async () => {
    setError(null);
    setDeleting(true);
    try {
      const res = await fetch(`/api/superadmin/companies/${company.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmName: typed }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error ?? "Could not delete the company.");
        setDeleting(false);
        return;
      }
      invalidate(["superadmin"]);
      toast.success(`${company.companyName} deleted`);
      router.push("/superadmin/companies");
    } catch {
      setError("Could not reach the server. Try again.");
      setDeleting(false);
    }
  };

  return (
    <section className="rounded-md border border-destructive/30 bg-card">
      <div className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold">Delete company</h3>
          <p className="text-xs text-muted-foreground">
            Removes the company from the platform and blocks all its users from signing in. Its records are kept and
            can be restored.
          </p>
        </div>
        <Button variant="destructive" size="sm" onClick={() => setOpen(true)}>
          <Trash2 className="mr-2 h-4 w-4" />
          Delete company
        </Button>
      </div>
      <Dialog
        open={open}
        onOpenChange={(o) => {
          if (deleting) return;
          setOpen(o);
          if (!o) {
            setTyped("");
            setError(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete {company.companyName}?</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              <li>Every user of this company is signed out and cannot sign in.</li>
              <li>Its login link and custom domain stop working.</li>
              <li>It disappears from the console. Its records are kept.</li>
            </ul>
            <div className="space-y-1">
              <Label htmlFor="confirm-name">
                Type <span className="font-semibold text-foreground">{company.companyName}</span> to confirm
              </Label>
              <Input id="confirm-name" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
            </div>
            {error && (
              <p role="alert" className="text-destructive">
                {error}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={remove} disabled={!matches || deleting}>
              {deleting ? "Deleting..." : "Delete company"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
