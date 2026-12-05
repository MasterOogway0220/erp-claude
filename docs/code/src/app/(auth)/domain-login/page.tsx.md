# src/app/(auth)/domain-login/page.tsx

## Why it exists
`/login` on a company's custom domain. The middleware rewrites `/login` here when the request's host is not one of the main app's hosts (`isPrimaryHost`). The page reads the `Host` header, finds the company whose `customDomain` matches, and renders its `CompanyLoginForm`. No matching company: 404 (so visiting `/domain-login` on the main domain shows nothing).

## Needs a live check
NextAuth's session cookie is set for whichever host the sign-in happened on, which is what we want here. This has not yet been tried on a real custom domain; test once the first domain is added in Vercel.
