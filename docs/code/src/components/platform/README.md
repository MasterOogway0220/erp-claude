# src/components/platform/: super admin console UI

Client pieces shared by the `/superadmin` pages. They reuse the app's own
`ui/` components and theme tokens; the console is part of the same product.

- [`platform-shell.tsx`](./platform-shell.tsx.md): console chrome (left rail, mobile top bar, sign out).
- [`open-dashboard-button.tsx`](./open-dashboard-button.tsx.md): enter a company's workspace.
- [`stat-tile.tsx`](./stat-tile.tsx.md): one labelled number.
- [`format.ts`](./format.ts.md): INR and "x ago" formatting.
- [`types.ts`](./types.ts.md): JSON shapes of `/api/superadmin/*`.
