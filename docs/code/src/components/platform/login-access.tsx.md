# src/components/platform/login-access.tsx

## Why it exists
The "Login access" section on the super admin's company page. Shows the company's login link and custom domain with copy buttons, a "Create login link" button for companies that have none (companies created before links existed, NPipe included), and an edit dialog for the link name and domain. Saves through `PATCH /api/superadmin/companies/:id/access`.

## Notes
- Changing the link breaks the old one; the dialog says so.
- Removing the link removes the domain too.
- A custom domain also needs DNS (a CNAME from the company) and the domain added to the Vercel project. That part is manual; the dialog says so.
