"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { useApiQuery } from "@/hooks/use-api-query";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { OpenDashboardButton } from "@/components/platform/open-dashboard-button";
import { formatAgo, formatInr } from "@/components/platform/format";
import { PlanBadge } from "@/components/platform/plan-controls";
import type { CompanyRow } from "@/components/platform/types";

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

export default function PlatformCompaniesPage() {
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim(), 300);
  const { data, isLoading, isError } = useApiQuery<{ companies: CompanyRow[] }>(
    ["superadmin", "companies", q],
    `/api/superadmin/companies${q ? `?q=${encodeURIComponent(q)}` : ""}`
  );
  const companies = data?.companies ?? [];

  return (
    <div className="space-y-4">
      <PageHeader title="Companies" description="Search a customer, review usage, or open their dashboard.">
        <Button asChild size="sm">
          <Link href="/superadmin/companies/new">
            <Plus className="mr-2 h-4 w-4" />
            Add company
          </Link>
        </Button>
      </PageHeader>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, GST, city or email"
          className="pl-9"
          aria-label="Search companies"
        />
      </div>

      {isError && (
        <p className="rounded-md border border-destructive/40 px-4 py-3 text-sm text-destructive">
          Could not load companies. Refresh the page to try again.
        </p>
      )}

      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Company</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead className="text-right">Users</TableHead>
              <TableHead className="text-right">Quotations</TableHead>
              <TableHead className="text-right">Invoiced this month</TableHead>
              <TableHead>Last activity</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [0, 1, 2, 3].map((i) => (
                <TableRow key={i}>
                  {[0, 1, 2, 3, 4, 5, 6].map((j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : companies.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-12 text-center text-sm text-muted-foreground">
                  {q ? `No company matches "${q}".` : "No companies yet. Add your first customer."}
                </TableCell>
              </TableRow>
            ) : (
              companies.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <Link href={`/superadmin/companies/${c.id}`} className="font-medium hover:underline">
                      {c.companyName}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {[c.regCity, c.regState].filter(Boolean).join(", ") || "No address"}
                      {c.gstNo && <span className="ml-2 font-mono">{c.gstNo}</span>}
                    </p>
                  </TableCell>
                  <TableCell>
                    <PlanBadge status={c.status} trialEndsAt={c.trialEndsAt} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {c.stats.activeUsers}
                    <span className="text-muted-foreground"> / {c.maxUsers ?? "no limit"}</span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {c.stats.quotationsThisMonth}
                    <span className="text-muted-foreground"> / {c.stats.quotations}</span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatInr(c.stats.invoiceValueThisMonth)}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{formatAgo(c.stats.lastActivityAt)}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/superadmin/companies/${c.id}`}>Details</Link>
                      </Button>
                      <OpenDashboardButton companyId={c.id} />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs text-muted-foreground">
        Users: active / plan limit. Quotations: this month / all time.
      </p>
    </div>
  );
}
