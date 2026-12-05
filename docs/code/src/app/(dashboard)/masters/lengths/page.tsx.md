# src/app/(dashboard)/masters/lengths/page.tsx

> Client page at `/masters/lengths`.

See [../README.md](../README.md) for this module's shared behaviour.

## What it does

Renders the `/masters/lengths` screen. 145 lines.

## How it works

- `"use client"` — runs in the browser.
- Fetches with TanStack Query (`useQuery`); server state is not duplicated into local state.
- Writes with `useMutation`, invalidating the affected query keys on success.
- Calls: `/api/masters/lengths`, `/api/masters/lengths/${id}`.

## Gotchas

- Any `Select` needs a non-empty `SelectItem` value; the codebase uses a `"NONE"` sentinel mapped to `""`.
- Role gating in the UI is cosmetic — the API is the boundary, and its role checks are currently disabled.

## Related

- [Module overview](../README.md)
- `src/components/shared/` — `DataTable`, `PageHeader`, `SmartCombobox`

## Excel import
Shows `CatalogImport` in the page header only when the active company keeps its own catalog. For NPipe nothing is rendered, so the page is unchanged.
