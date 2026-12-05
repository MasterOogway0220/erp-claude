# src/components/auth/company-login-form.tsx

## Why it exists
The sign-in form on a company's own login page (`/c/<slug>/login` or its custom domain). It shows that company's logo (or initials) and name, and applies its brand colour to the primary button.

## How it works
Same flow as the shared login page: password, then the emailed 6-digit code when `NEXT_PUBLIC_OTP_ENABLED` is on. Every request carries `companySlug`: `signIn("credentials", { ..., companySlug })` and `requestLoginOtp(email, password, slug)`. The server (`src/lib/auth.ts`, `/api/auth/otp/request`) refuses anyone who is not that company's user with the same "Invalid email or password" a wrong password gets, so the page cannot be used to discover which company an address belongs to.

## Why not reuse the shared /login page
`src/app/(auth)/login/page.tsx` is NPipe's page and must not change (standing rule). The form logic is duplicated here instead of extracted from it.
