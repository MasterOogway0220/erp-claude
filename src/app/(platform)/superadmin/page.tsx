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
import type { Overview } from "@/components/platform/types";

type Row = Overview["mostActive"][number];

function CompanyList({
  title,
  description,
  rows,
  loading,
  empty,
  meta,
}: {
  title: string;
  description: string;
  rows: Row[] | undefined;
  loading: boolean;
  empty: string;
  meta: (row: Row) => string;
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
              <OpenDashboardButton companyId={row.id} variant="outline" />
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

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Companies" value={t?.companies ?? 0} loading={isLoading} />
        <StatTile label="Active users" value={t?.activeUsers ?? 0} loading={isLoading} />
        <StatTile label="Quotations this month" value={t?.quotationsThisMonth ?? 0} loading={isLoading} />
        <StatTile
          label="Invoiced this month"
          value={formatInr(t?.invoiceValueThisMonth ?? 0)}
          hint={t ? `${t.invoicesThisMonth} invoices` : undefined}
          loading={isLoading}
        />
      </div>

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
