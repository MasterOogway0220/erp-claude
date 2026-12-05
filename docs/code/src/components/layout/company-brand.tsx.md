# src/components/layout/company-brand.tsx

> Applies the company's brand colour to the tenant workspace.

## Why this exists
Each customer company may pick its own accent colour on its Company master.
Everything else in the design stays the same for all companies.

## What it does
Renders nothing. When the active company has a `brandColor`, sets the
variables from `brandCssVars` as inline styles on `<html>`, and removes them
on unmount or change. No colour (NPipe and every pre-branding company) means
the product default.

## Gotchas and constraints
The colour arrives after the first paint (one cached request), so a branded
company briefly sees the default accent on a hard reload.

## Related
`src/hooks/use-active-company.ts`, `src/lib/platform/brand.ts`, `src/app/(dashboard)/layout.tsx`.
