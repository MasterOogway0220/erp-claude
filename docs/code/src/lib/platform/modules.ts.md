# src/lib/platform/modules.ts

> The sellable modules and the rules of a company's plan: modules, trial, suspension, brand colour format.

## Why this exists
The product is sold per company with a chosen set of modules, a user limit and
a one-month trial. The same rules are needed in NextAuth (sign-in), `rbac.ts`
(API), the tenant sidebar and the super admin console, so they live in one
pure file with no server or React imports.

## What it does
- `PLATFORM_MODULES`: key, label and description of each sellable module:
  quotation, sales (order processing incl. tenders), purchase, inventory,
  quality, dispatch, finance, reports. Keys match the sidebar's `moduleKey`
  and `rbac.ts`'s `MODULE_TO_ACCESS_KEY`. Dashboard, Masters, Alerts and Admin
  are not modules; every company has them.
- `parseEnabledModules(raw)` / `serializeEnabledModules(keys)`: LongText JSON to and from `string[] | null`. null = unrestricted.
- `isModuleEnabled(list, key)`: true when the list is null or the key is not a sellable module.
- `TRIAL_MONTHS` (1) and `trialEndFrom(date)`.
- `companyBlockReason(company, now)`: `"SUSPENDED"`, `"TRIAL_EXPIRED"` or null.
- `COMPANY_BLOCK_ERROR` (codes thrown from `authorize()`) and `COMPANY_BLOCK_MESSAGE` (text shown on the login page).
- `isHexColor(value)`: `#rrggbb` only.

## Gotchas and constraints
- A malformed `enabledModules` value reads as "every module", not "none". Fails open on purpose: a corrupt row must not lock a paying customer out. Writes always go through `serializeEnabledModules`.
- An ACTIVE company is never blocked, whatever its `trialEndsAt` says.

## Related
`src/lib/auth.ts`, `src/lib/rbac.ts`, `src/components/layout/sidebar.tsx`, `src/lib/platform/modules.test.ts`.
