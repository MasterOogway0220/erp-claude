# scripts/set-super-admin.ts

## Why it exists
Creates or updates the platform operator account (role SUPER_ADMIN, no company), the only account that can sign in at `/superadmin/login`. The email and password come from environment variables (`SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD`), so no password is ever written into the repo; the database stores only a bcrypt hash.

## Behaviour
- Refuses an email that already belongs to a company user.
- Existing super admin with that email: password reset and account reactivated.
- `RETIRE_OTHER_SUPER_ADMINS=1`: deactivates (does not delete) every other SUPER_ADMIN. Without it, they are only listed.
- Never reads or changes any company's users or data.
