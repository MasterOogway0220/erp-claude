# src/app/(dashboard)/masters/company/[id]/edit/page.tsx

> Client page at `/masters/company/[id]/edit`.

See [../../../README.md](../../../README.md) for this module's shared behaviour.

## What it does

Renders the `/masters/company/[id]/edit` screen. 488 lines.

## How it works

- `"use client"` — runs in the browser.
- Calls: `/api/gst/search`, `/api/masters/company`, `/api/masters/company/${id}`, `/api/upload`, `https://api.postalpincode.in/pincode/${value}`.
- Reads the company list through `useCompaniesQuery` (`["companies"]`) and picks the row by id rather than re-fetching it.

## Gotchas

- Any `Select` needs a non-empty `SelectItem` value; the codebase uses a `"NONE"` sentinel mapped to `""`.
- Role gating in the UI is cosmetic — the API is the boundary, and its role checks are currently disabled.

## Brand colour
Below the logo, a colour picker sets the company's brand colour (sent as
`brandColor`). "Use default" clears it. After saving, the `active-company`
query is invalidated so the sidebar logo and accent colour update without a
reload. The company picks its own logo and colour here; the platform console
does not.

## Related

- [Module overview](../../../README.md)
- `src/components/shared/` — `DataTable`, `PageHeader`, `SmartCombobox`
