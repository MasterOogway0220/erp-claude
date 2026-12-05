"use client";

import { differenceInCalendarDays, format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { PLATFORM_MODULES } from "@/lib/platform/modules";
import type { CompanyStatus } from "./types";

/** Status badge with trial countdown: "Trial, 12 days left" / "Trial ended". */
export function PlanBadge({ status, trialEndsAt }: { status: CompanyStatus; trialEndsAt: string | null }) {
  if (status === "SUSPENDED") return <Badge variant="destructive">Suspended</Badge>;
  if (status === "ACTIVE") return <Badge variant="secondary">Active</Badge>;
  if (!trialEndsAt) return <Badge variant="outline">Trial</Badge>;
  const days = differenceInCalendarDays(new Date(trialEndsAt), new Date());
  if (days <= 0) return <Badge variant="destructive">Trial ended</Badge>;
  return (
    <Badge variant="outline" title={`Ends ${format(new Date(trialEndsAt), "d MMM yyyy")}`}>
      Trial, {days} {days === 1 ? "day" : "days"} left
    </Badge>
  );
}

/** Checkbox list of the sellable modules. `value` null = every module. */
export function ModulePicker({
  value,
  onChange,
  idPrefix,
}: {
  value: string[];
  onChange: (keys: string[]) => void;
  idPrefix: string;
}) {
  const toggle = (key: string, on: boolean) =>
    onChange(on ? [...value, key] : value.filter((k) => k !== key));
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {PLATFORM_MODULES.map((m) => {
        const id = `${idPrefix}-${m.key}`;
        return (
          <label key={m.key} htmlFor={id} className="flex cursor-pointer items-start gap-2 rounded-md border p-3">
            <Checkbox
              id={id}
              checked={value.includes(m.key)}
              onCheckedChange={(v) => toggle(m.key, v === true)}
              className="mt-0.5"
            />
            <span>
              <span className="block text-sm font-medium">{m.label}</span>
              <span className="block text-xs text-muted-foreground">{m.description}</span>
            </span>
          </label>
        );
      })}
    </div>
  );
}

export function moduleLabels(keys: string[] | null): string {
  if (keys === null) return "All modules";
  if (keys.length === 0) return "None";
  return PLATFORM_MODULES.filter((m) => keys.includes(m.key))
    .map((m) => m.label)
    .join(", ");
}
