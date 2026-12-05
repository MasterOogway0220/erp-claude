import { formatDistanceToNowStrict } from "date-fns";

/** Indian-style short currency: 1.25 Cr, 4.30 L, else grouped rupees. */
export function formatInr(value: number): string {
  if (value >= 1e7) return `₹${(value / 1e7).toFixed(2)} Cr`;
  if (value >= 1e5) return `₹${(value / 1e5).toFixed(2)} L`;
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

/** "3 days ago", or "Never" for a missing timestamp. */
export function formatAgo(iso: string | null | undefined): string {
  if (!iso) return "Never";
  return `${formatDistanceToNowStrict(new Date(iso))} ago`;
}
