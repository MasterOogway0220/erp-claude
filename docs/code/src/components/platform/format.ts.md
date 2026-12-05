# src/components/platform/format.ts

> Display helpers for the console.

## What it does
- `formatInr(n)`: `₹1.25 Cr` above one crore (10^7), `₹4.30 L` above one lakh (10^5), else grouped rupees.
- `formatAgo(iso)`: "3 days ago", or "Never" for null.

## Domain notes
Lakh and crore are the Indian units customers read amounts in.

## Related
Used by every console page.
