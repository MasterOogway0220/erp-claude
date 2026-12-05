"use client";

import { use, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { ArrowLeft, Pencil } from "lucide-react";
import { toast } from "sonner";
import { useApiQuery, useInvalidate } from "@/hooks/use-api-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatTile } from "@/components/platform/stat-tile";
import { OpenDashboardButton } from "@/components/platform/open-dashboard-button";
import { formatAgo, formatInr } from "@/components/platform/format";
import type { CompanyDetail, CompanyStatus } from "@/components/platform/types";
import { ModulePicker, PlanBadge, moduleLabels } from "@/components/platform/plan-controls";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ALL_MODULE_KEYS } from "@/lib/platform/modules";
import { LoginAccessSection } from "@/components/platform/login-access";
import { DeleteCompanySection } from "@/components/platform/delete-company";

const EDITABLE = [
  ["companyName", "Company name"],
  ["companyType", "Business type"],
  ["regAddressLine1", "Address"],
  ["regCity", "City"],
  ["regState", "State"],
  ["regPincode", "Pincode"],
  ["gstNo", "GST number"],
  ["panNo", "PAN"],
  ["email", "Company email"],
  ["telephoneNo", "Phone"],
  ["website", "Website"],
] as const;
type EditKey = (typeof EDITABLE)[number][0];

function EditDetailsDialog({
  company,
  open,
  onOpenChange,
}: {
  company: CompanyDetail["company"];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const invalidate = useInvalidate();
  const initial = Object.fromEntries(EDITABLE.map(([k]) => [k, company[k] ?? ""])) as Record<EditKey, string>;
  const [form, setForm] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setError(null);
    setSaving(true);
    try {
      const changed = Object.fromEntries(EDITABLE.filter(([k]) => form[k] !== initial[k]).map(([k]) => [k, form[k]]));
      if (Object.keys(changed).length === 0) {
        onOpenChange(false);
        return;
      }
      const res = await fetch(`/api/superadmin/companies/${company.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changed),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Could not save the changes.");
        return;
      }
      invalidate(["superadmin"]);
      toast.success("Company details saved");
      onOpenChange(false);
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit company details</DialogTitle>
        </DialogHeader>
        <div className="grid max-h-[60vh] gap-4 overflow-y-auto sm:grid-cols-2">
          {EDITABLE.map(([key, label]) => (
            <div key={key} className={`space-y-1 ${key === "regAddressLine1" ? "sm:col-span-2" : ""}`}>
              <Label htmlFor={`edit-${key}`}>{label}</Label>
              <Input
                id={`edit-${key}`}
                value={form[key]}
                className={key === "gstNo" ? "font-mono" : undefined}
                onChange={(e) =>
                  setForm({ ...form, [key]: key === "gstNo" ? e.target.value.toUpperCase() : e.target.value })
                }
              />
            </div>
          ))}
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EditPlanDialog({
  company,
  onOpenChange,
}: {
  company: CompanyDetail["company"];
  onOpenChange: (open: boolean) => void;
}) {
  const invalidate = useInvalidate();
  const [status, setStatus] = useState<CompanyStatus>(company.status);
  const [trialEndsAt, setTrialEndsAt] = useState(
    company.trialEndsAt ? format(new Date(company.trialEndsAt), "yyyy-MM-dd") : ""
  );
  const [unlimitedUsers, setUnlimitedUsers] = useState(company.maxUsers === null);
  const [maxUsers, setMaxUsers] = useState(String(company.maxUsers ?? 5));
  const [allModules, setAllModules] = useState(company.modules === null);
  const [modules, setModules] = useState<string[]>(company.modules ?? ALL_MODULE_KEYS);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setError(null);
    const limit = Number(maxUsers);
    if (!unlimitedUsers && (!Number.isInteger(limit) || limit < 1)) {
      setError("User limit must be a whole number of at least 1.");
      return;
    }
    if (!allModules && modules.length === 0) {
      setError("Pick at least one module.");
      return;
    }
    if (status === "TRIAL" && !trialEndsAt) {
      setError("A trial needs an end date.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/superadmin/companies/${company.id}/plan`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          // End of the chosen day, local time, so "ends 5 Jan" means usable all of 5 Jan.
          trialEndsAt: trialEndsAt ? new Date(`${trialEndsAt}T23:59:59`).toISOString() : null,
          maxUsers: unlimitedUsers ? null : limit,
          modules: allModules ? null : modules,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Could not save the plan.");
        return;
      }
      invalidate(["superadmin"]);
      toast.success("Plan saved. Signed-in users pick it up within 5 minutes.");
      onOpenChange(false);
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit plan</DialogTitle>
        </DialogHeader>
        <div className="max-h-[65vh] space-y-5 overflow-y-auto">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="plan-status">Status</Label>
              <Select value={status} onValueChange={(v) => v && setStatus(v as CompanyStatus)}>
                <SelectTrigger id="plan-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="TRIAL">Trial</SelectItem>
                  <SelectItem value="ACTIVE">Active (paid)</SelectItem>
                  <SelectItem value="SUSPENDED">Suspended (no one can sign in)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="plan-trial-end">Trial ends</Label>
              <Input
                id="plan-trial-end"
                type="date"
                value={trialEndsAt}
                onChange={(e) => setTrialEndsAt(e.target.value)}
                disabled={status !== "TRIAL"}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="plan-max-users">User limit</Label>
            <div className="flex items-center gap-4">
              <Input
                id="plan-max-users"
                type="number"
                min={1}
                className="w-32"
                value={maxUsers}
                onChange={(e) => setMaxUsers(e.target.value)}
                disabled={unlimitedUsers}
              />
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={unlimitedUsers} onCheckedChange={(v) => setUnlimitedUsers(v === true)} />
                No limit
              </label>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Modules</Label>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={allModules} onCheckedChange={(v) => setAllModules(v === true)} />
                All modules, including future ones
              </label>
            </div>
            {!allModules && <ModulePicker idPrefix="plan-module" value={modules} onChange={setModules} />}
          </div>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? "Saving..." : "Save plan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function CompanyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, isLoading, isError, error } = useApiQuery<CompanyDetail>(
    ["superadmin", "company", id],
    `/api/superadmin/companies/${id}`
  );
  const [editing, setEditing] = useState(false);
  const [editingPlan, setEditingPlan] = useState(false);

  if (isError) {
    return (
      <div className="space-y-4">
        <BackLink />
        <p className="rounded-md border border-destructive/40 px-4 py-3 text-sm text-destructive">
          {error instanceof Error && error.message.includes("404")
            ? "This company does not exist or was removed."
            : "Could not load this company. Refresh the page to try again."}
        </p>
      </div>
    );
  }

  const c = data?.company;
  const s = data?.stats;

  return (
    <div className="space-y-6">
      <BackLink />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          {isLoading || !c ? (
            <>
              <Skeleton className="h-7 w-64" />
              <Skeleton className="mt-2 h-4 w-48" />
            </>
          ) : (
            <>
              <h2 className="truncate text-xl font-semibold tracking-tight">{c.companyName}</h2>
              <p className="text-sm text-muted-foreground">
                {[c.companyType, [c.regCity, c.regState].filter(Boolean).join(", ")].filter(Boolean).join(" · ")}
                {c.gstNo && <span className="ml-2 font-mono">{c.gstNo}</span>}
              </p>
              <p className="text-xs text-muted-foreground">Customer since {format(new Date(c.createdAt), "d MMM yyyy")}</p>
            </>
          )}
        </div>
        {c && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit details
            </Button>
            <OpenDashboardButton companyId={c.id} />
          </div>
        )}
      </div>

      <section className="rounded-md border">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h3 className="text-sm font-semibold">Plan</h3>
          {c && (
            <Button variant="outline" size="sm" onClick={() => setEditingPlan(true)}>
              Edit plan
            </Button>
          )}
        </div>
        {isLoading || !c || !s ? (
          <div className="p-4">
            <Skeleton className="h-12 w-full" />
          </div>
        ) : (
          <dl className="grid gap-4 p-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-muted-foreground">Status</dt>
              <dd className="mt-1">
                <PlanBadge status={c.status} trialEndsAt={c.trialEndsAt} />
                {c.status === "TRIAL" && c.trialEndsAt && (
                  <span className="ml-2 text-xs text-muted-foreground">
                    ends {format(new Date(c.trialEndsAt), "d MMM yyyy")}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Users</dt>
              <dd className="mt-1 tabular-nums">
                {s.activeUsers} active of {c.maxUsers ?? "unlimited"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Modules</dt>
              <dd className="mt-1">{moduleLabels(c.modules)}</dd>
            </div>
          </dl>
        )}
      </section>

      <LoginAccessSection company={c} loading={isLoading} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Active users" value={s?.activeUsers ?? 0} hint={s ? `${s.totalUsers} total` : undefined} loading={isLoading} />
        <StatTile
          label="Quotations"
          value={s?.quotations ?? 0}
          hint={s ? `${s.quotationsThisMonth} this month` : undefined}
          loading={isLoading}
        />
        <StatTile
          label="Orders"
          value={s ? s.salesOrders + s.purchaseOrders : 0}
          hint={s ? `${s.salesOrders} sales, ${s.purchaseOrders} purchase` : undefined}
          loading={isLoading}
        />
        <StatTile
          label="Invoiced this month"
          value={formatInr(s?.invoiceValueThisMonth ?? 0)}
          hint={s ? `${s.invoicesThisMonth} invoices` : undefined}
          loading={isLoading}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-md border">
          <h3 className="border-b px-4 py-3 text-sm font-semibold">Last 6 months</h3>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Month</TableHead>
                <TableHead className="text-right">Quotations</TableHead>
                <TableHead className="text-right">Invoiced</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading || !data
                ? [0, 1, 2].map((i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={3}>
                        <Skeleton className="h-5 w-full" />
                      </TableCell>
                    </TableRow>
                  ))
                : [...data.trend].reverse().map((p) => (
                    <TableRow key={p.month}>
                      <TableCell>{format(new Date(`${p.month}-01T00:00:00`), "MMM yyyy")}</TableCell>
                      <TableCell className="text-right tabular-nums">{p.quotations}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatInr(p.invoiceValue)}</TableCell>
                    </TableRow>
                  ))}
            </TableBody>
          </Table>
        </section>

        <section className="rounded-md border">
          <h3 className="border-b px-4 py-3 text-sm font-semibold">Recent activity</h3>
          {isLoading || !data ? (
            <div className="space-y-3 p-4">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-5 w-full" />
              ))}
            </div>
          ) : data.recentActivity.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">No activity recorded yet.</p>
          ) : (
            <ul className="divide-y text-sm">
              {data.recentActivity.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-2">
                  <span className="min-w-0 truncate">
                    <span className="font-medium">{a.user?.name ?? "System"}</span>{" "}
                    <span className="text-muted-foreground">
                      {a.action.toLowerCase().replace(/_/g, " ")} {a.tableName}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatAgo(a.timestamp)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-md border">
        <h3 className="border-b px-4 py-3 text-sm font-semibold">Users</h3>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last login</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading || !data ? (
                [0, 1].map((i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={5}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                ))
              ) : data.users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                    No users yet.
                  </TableCell>
                </TableRow>
              ) : (
                data.users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{u.name}</TableCell>
                    <TableCell className="text-muted-foreground">{u.email}</TableCell>
                    <TableCell>{u.role}</TableCell>
                    <TableCell>
                      <Badge variant={u.isActive ? "secondary" : "outline"}>{u.isActive ? "Active" : "Disabled"}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatAgo(u.lastLogin)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      {c && <DeleteCompanySection company={c} />}

      {c && editing && <EditDetailsDialog company={c} open={editing} onOpenChange={setEditing} />}
      {c && editingPlan && <EditPlanDialog company={c} onOpenChange={setEditingPlan} />}
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/superadmin/companies" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft className="h-4 w-4" />
      All companies
    </Link>
  );
}
