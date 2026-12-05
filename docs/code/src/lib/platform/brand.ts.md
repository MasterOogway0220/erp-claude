# src/lib/platform/brand.ts

> Turns a company's brand colour into theme CSS variables.

## What it does
`brandCssVars(hex)` returns `--primary`, `--ring` and `--primary-foreground`
values, or null for anything that is not `#rrggbb`. `relativeLuminance(hex)`
is the WCAG formula; above 0.5 the foreground text flips to near-black so
buttons stay readable on light colours.

## Gotchas and constraints
Only the accent changes. Fonts, layout, radius and every other token stay the product's own, by design.

## Related
`src/components/layout/company-brand.tsx`, `src/lib/platform/modules.test.ts`.
