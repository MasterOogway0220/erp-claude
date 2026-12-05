# src/components/platform/plan-controls.tsx

> Plan widgets for the super admin console.

## What it does
- `PlanBadge`: Active / Suspended / "Trial, N days left" / "Trial ended".
- `ModulePicker`: one checkbox card per sellable module.
- `moduleLabels(keys)`: "All modules" for null, else the labels joined.

## Related
`src/lib/platform/modules.ts`; used by the console's overview, companies list, onboarding and company pages.
