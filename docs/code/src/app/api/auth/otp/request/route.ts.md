# src/app/api/auth/otp/request/route.ts

> `/api/auth/otp/request` — POST

See [../../README.md](../../README.md) for this module's shared behaviour, and
[the API pattern](../../../README.md) for the conventions every route follows.

## What it does

Operates on `user`.

- **POST** — Create

## How it works

- **Not company-scoped.** Either catalogue data (deliberately global) or scoped via a parent record — verify which before changing.

## Gotchas

- Confirm the company-scoping story before reusing this as a template.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Company plan
After the password check, a blocked company (suspended or trial ended) gets
403 with the human message, and no code is sent. Mirrors `authorize()`.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- [Module overview](../../README.md)

## Company login links
When the body has `companySlug`, the user must belong to that company (`companyLinkAllows`), else 401 "Invalid credentials". Checked after the password, so it reveals nothing to a wrong password.
