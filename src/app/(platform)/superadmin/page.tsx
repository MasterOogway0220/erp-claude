"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useApiQuery } from "@/hooks/use-api-query";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatTile } from "@/components/platform/stat-tile";
import { OpenDashboardButton } from "@/components/platform/open-dashboard-button";
import { formatAgo, formatInr } from "@/components/platform/format";
import { PlanBadge } from "@/components/platform/plan-controls";
import type { Overview } from "@/components/platform/types";

type Row = Overview["mostActive"][number];

function CompanyList({
  title,
  description,
  rows,
  loading,
  empty,
  meta,
  badge,
}: {
  title: string;
  description: string;
  rows: Row[] | undefined;
  loading: boolean;
  empty: string;
  meta: (row: Row) => string;
  badge?: (row: Row) => React.ReactNode;
}) {
  return (
    <section className="rounded-md border">
      <div className="border-b px-4 py-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      {loading ? (
        <div className="space-y-3 p-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
      ) : !rows?.length ? (
        <p className="px-4 py-8 text-center text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="divide-y">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <Link href={`/superadmin/companies/${row.id}`} className="min-w-0 hover:underline">
                <p className="truncate text-sm font-medium">{row.companyName}</p>
                <p className="truncate text-xs text-muted-foreground">{meta(row)}</p>
              </Link>
              <div className="flex shrink-0 items-center gap-2">
                {badge?.(row)}
                <OpenDashboardButton companyId={row.id} variant="outline" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function PlatformOverviewPage() {
  const { data, isLoading, isError } = useApiQuery<Overview>(["superadmin", "overview"], "/api/superadmin/overview");
  const t = data?.totals;

  return (
    <div className="space-y-6">
      <PageHeader title="Overview" description="Every customer company on the platform.">
        <Button asChild size="sm">
          <Link href="/superadmin/companies/new">
            <Plus className="mr-2 h-4 w-4" />
            Add company
          </Link>
        </Button>
      </PageHeader>

      {isError && (
        <p className="rounded-md border border-destructive/40 px-4 py-3 text-sm text-destructive">
          Could not load the overview. Refresh the page to try again.
        </p>
      )}

      {!!data?.usersWithoutCompany.length && (
        <section role="alert" className="rounded-md border border-destructive/40">
          <div className="border-b border-destructive/40 px-4 py-3">
            <h3 className="text-sm font-semibold text-destructive">
              {data.usersWithoutCompany.length} login{data.usersWithoutCompany.length === 1 ? "" : "s"} without a company
            </h3>
            <p className="text-xs text-muted-foreground">
              These users see no data until they are assigned to their company. Assign them in the database or
              recreate them from the company&apos;s admin panel.
            </p>
          </div>
          <ul className="divide-y text-sm">
            {data.usersWithoutCompany.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
                <span>
                  <span className="font-medium">{u.name}</span>{" "}
                  <span className="text-muted-foreground">{u.email}</span>
                </span>
                <span className="text-xs text-muted-foreground">
                  {u.role}
                  {u.isActive ? "" : ", disabled"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Companies"
          value={t?.companies ?? 0}
          hint={t ? `${t.onTrial} on trial, ${t.suspended} suspended` : undefined}
          loading={isLoading}
        />
        <StatTile label="Active users" value={t?.activeUsers ?? 0} loading={isLoading} />
        <StatTile label="Quotations this month" value={t?.quotationsThisMonth ?? 0} loading={isLoading} />
        <StatTile
          label="Invoiced this month"
          value={formatInr(t?.invoiceValueThisMonth ?? 0)}
          hint={t ? `${t.invoicesThisMonth} invoices` : undefined}
          loading={isLoading}
        />
      </div>

      <CompanyList
        title="Trials ending"
        description="Trials ending in the next 7 days, or already ended. Their users cannot sign in after the end date."
        rows={data?.trialsEnding}
        loading={isLoading}
        empty="No trial ends in the next 7 days."
        meta={(r) => `${r.stats.activeUsers} active users · last activity ${formatAgo(r.stats.lastActivityAt)}`}
        badge={(r) => <PlanBadge status={r.status} trialEndsAt={r.trialEndsAt} />}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <CompanyList
          title="Recently active"
          description="Companies with the latest recorded activity."
          rows={data?.mostActive}
          loading={isLoading}
          empty="No activity recorded yet."
          meta={(r) => `Last activity ${formatAgo(r.stats.lastActivityAt)} · ${r.stats.activeUsers} active users`}
        />
        <CompanyList
          title="Gone quiet"
          description="No activity in the last 30 days. Worth a call."
          rows={data?.quiet}
          loading={isLoading}
          empty="Every company has been active in the last 30 days."
          meta={(r) => `Last activity ${formatAgo(r.stats.lastActivityAt)}`}
        />
      </div>
    </div>
  );
}
