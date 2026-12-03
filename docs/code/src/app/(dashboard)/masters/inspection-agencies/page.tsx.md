# src/app/(dashboard)/masters/inspection-agencies/page.tsx

> Client page at `/masters/inspection-agencies`.

See [../README.md](../README.md) for this module's shared behaviour.

## What it does

The master list of third-party inspection (TPI) agencies: the independent
inspectors (e.g. surveyors appointed by the client) who witness tests and stamp
material before dispatch. Sales orders, inspections, inspection offers, lab
letters and quality requirements pick an agency from this list.

Add, edit and delete agencies from here. It is linked in the sidebar under
Masters → TPI Agencies.

## How it works

- `"use client"` — runs in the browser.
- Lists with `GET /api/masters/inspection-agencies?includeInactive=true`, so
  inactive agencies stay visible and can be re-activated. Query key
  `["inspection-agencies", "all"]`; invalidating `["inspection-agencies"]`
  refreshes it and every picker.
- Add → `POST`; Edit → `PATCH /api/masters/inspection-agencies/{id}`;
  Delete (browser `confirm`) → `DELETE .../{id}`. API error text is shown in the toast.

## Gotchas

- Delete is refused by the API for an agency already used on any record; the
  toast tells the user to mark it inactive instead.
- Any `Select` needs a non-empty `SelectItem` value; the codebase uses a `"NONE"` sentinel mapped to `""`.
- Role gating in the UI is cosmetic — the API is the boundary, and its role checks are currently disabled.

## Related

- [Module overview](../README.md)
- `src/components/shared/` — `DataTable`, `PageHeader`, `SmartCombobox`
