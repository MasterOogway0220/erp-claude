# src/app/(auth)/c/[slug]/login/page.tsx

## Why it exists
A company's own sign-in page. Server component: validates the slug (`isValidSlug`), loads the public company fields (`loginCompanyBy`) and renders `CompanyLoginForm`. An invalid or unknown slug is a 404. The page is marked noindex. Outside the middleware matcher on purpose: it must be reachable signed out.
