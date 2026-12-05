# src/lib/rbac.ts

> The API-side access gate: authenticate the request, resolve the active
> company, and return a company filter for queries.
> **Role enforcement is currently disabled by owner decision — read on.**

## Why this exists

Every API route needs the same three things before it can do anything: is
there a valid session, which company is this user acting for, and may they
perform this action. Doing that per route is 208 chances to forget one.

The **company filter** is the part that still matters most. There are three
companies in this database and a query missing its filter silently returns
another company's data.

## What it does

| Export | Purpose |
|---|---|
| `checkAccess(module, action)` | Session check + company resolution. Returns `{ authorized, session, response?, companyId }`. |
| `checkAuth()` | Same, without the module/action arguments. |
| `companyFilter(companyId)` | `{ companyId }`, to spread into a `where`. With no company it returns `{ companyId: NO_COMPANY }`, which matches nothing (fails closed). |
| `NO_COMPANY` | `"__no_company__"`, the never-matching id. |
| `QA_ROLES`, `MANAGER_ROLES` | Role lists — currently every role. |
| `MODULE_ACCESS` | The role matrix. Retained as documentation and restore path. |
| `MIN_PASSWORD_LENGTH` | `12`. The one password minimum for every route that sets a password (same as `/api/auth/change-password`). |
| `userWriteError(actorRole, targetRole, newRole?)` | Guard for any route that creates a user or changes a user's role or credentials. Returns an error string (the route answers **403**) or `null` when allowed. |

Standard usage:

```ts
const { authorized, response, companyId } = await checkAccess("quotation", "read");
if (!authorized) return response!;
const rows = await prisma.quotation.findMany({ where: { ...companyFilter(companyId) } });
```

## How it works

### What still runs

1. `getServerSession`. No `session.user.id` → 401.
2. **Sandbox backstop** (`sandboxUnrouted`): a sandbox session
   (`session.user.isSandbox`) on a request that middleware did not mark with
   `x-erp-sandbox` → **500**, because its queries would run on the real tables.
   Normal cause: a new API path outside the middleware matcher. See
   [the sandbox module](./sandbox/README.md).
3. `getActiveCompanyId(session)`.
4. Return authorised.

The 401 check is written as `!session?.user?.id` rather than `!session`
deliberately. A **blanked JWT** — which is what the `jwt` callback returns for
a deactivated user or an expired absolute session — decodes to a truthy object
with `user` undefined. Testing `!session` would pass it through and crash later
at `session.user.id`, producing a 500 instead of a clean 401.

### What no longer runs

```ts
// ponytail: RBAC enforcement disabled per owner request (2026-07-16) — every
// authenticated user gets every action.
void MODULE_TO_ACCESS_KEY;
```

The role matrix and the per-employee grant check were removed on request.
`MODULE_ACCESS` is kept because it is still the type source for the `module`
argument, and because it is the specification to restore from. `QA_ROLES` and
`MANAGER_ROLES` were widened to include every role for the same reason.

**The practical consequence:** the only access control left is authentication
plus company scoping. Any logged-in user can call any endpoint. This matters
when reading a route that looks gated — `checkAccess("quotation", "approve")`
reads like an approval gate and is currently just a login check.

`src/lib/access/module-access.ts` has the matching removal on the UI side.
Restoring one without the other gives a sidebar that hides what the API serves,
or the reverse.

### `userWriteError`: the one role check that still enforces

Despite the matrix being off, this guard is live, because without it role
escalation is trivial. The defect it closes: any ADMIN could open the user
editor on the SUPER_ADMIN account, reset its password, log in as it and then
switch into every company (see `getActiveCompanyId` below). An ADMIN could also
simply create a new user with role `SUPER_ADMIN`.

Rules, in order:

1. `newRole` given (not `undefined`/`null`/`""`) and not a value of the Prisma
   `UserRole` enum → `"Invalid role"`. Applies to everyone, SUPER_ADMIN
   included; previously an arbitrary string reached Prisma and surfaced as a
   500.
2. Actor is `SUPER_ADMIN` → allowed.
3. `newRole === "SUPER_ADMIN"` → refused (only a SUPER_ADMIN may grant it).
4. `targetRole === "SUPER_ADMIN"` → refused (only a SUPER_ADMIN may edit, reset
   or deactivate an existing SUPER_ADMIN account).

`targetRole` is the **current** role of the user being changed, loaded by the
caller from the database (pass `null` when creating). Never take it from the
request body. Callers: `api/admin/users` (POST), `api/admin/users/[id]`
(PATCH/PUT), `api/masters/employees` (POST) and `api/masters/employees/[id]`
(PATCH, only when the body touches the linked login).

### `getActiveCompanyId`

Normally the user's own `companyId`. **SUPER_ADMIN** may switch companies via
an `activeCompanyId` cookie, which is how the superadmin portal operates across
tenants. Everyone else is pinned.

### `companyFilter` fails closed for a null company (since 2026-12-05)

It used to return `{}` for a null company, which removed the isolation
entirely: a user with no company, or the super admin before opening one, read
every customer's rows. Once the product was sold to several companies that was
a cross-customer leak, so it now returns a filter that matches nothing. A
tenant login without a company therefore sees no data; the super admin
console's Overview lists such logins so they can be assigned.

The related trap, seen elsewhere in the codebase: passing `undefined` to a
Prisma `where` field drops that condition entirely. `document-numbering.ts`
uses `companyId ?? null` explicitly for this reason.

## Domain notes

**Catalogue data is deliberately unscoped.** `ProductSpecMaster`,
`SizeMaster`, `AdditionalSpecOption` and similar are shared across all three
companies — the physical steel is the same regardless of which entity sells it,
and the test user belongs to a different company from the live data. Routes
serving catalogue masters intentionally omit `companyFilter`, and adding one
would empty the dropdowns for some users. The affected routes carry a comment
saying so.

## Gotchas and constraints

- **Do not read `MODULE_ACCESS` as current behaviour.**
- `AuthResult.session` is typed `any`.
- `checkAccess` is async and hits `getServerSession` on every call; routes
  making several calls should destructure once.
- Company isolation is per query, not enforced at the database.
- A new route that creates users or changes roles/passwords must call
  `userWriteError` and check `MIN_PASSWORD_LENGTH`; nothing does it for you.
- The client-side forms also enforce 12 characters, but only as a convenience;
  the server check is the real one.

## Company plan (module) enforcement
Role gating is still off, but `checkAccess(module, ...)` now refuses (403
"This module is not included in your company's plan") a module the company's
plan excludes. `MODULE_TO_ACCESS_KEY` maps the RBAC module to the plan key
(`quotation`, `sales`, `purchase`, `inventory`, `quality`, `dispatch`,
`finance`, `reports`); keys outside that list (masters, admin, alerts) are
always allowed. A tenant user's plan comes from the session
(`session.user.companyModules`); for the super admin the opened company is
read from the DB with `realPrisma`, so the operator sees exactly what the
customer sees. `checkAuth()` does no module check: routes that use only
`checkAuth` are not plan-gated. See `src/lib/platform/modules.ts`.

## Related

- `src/lib/auth.ts` — session and the JWT callbacks.
- `src/lib/access/module-access.ts` — the UI-side twin, same removal.
- `src/middleware.ts` — route-level auth before a handler runs, and the
  sandbox marker the backstop above relies on.
- `src/lib/sandbox/context.ts` — `currentSandbox()`.
- `src/lib/rbac.user-write.test.ts` — unit tests for `userWriteError`.
