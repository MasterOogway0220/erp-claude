# src/app/api/public/company-logo/[slug]/route.ts

## Why it exists
The logo on a company's public login page. Uploaded files are served by `/api/files/<id>`, which needs a session; a visitor to the login page has none.

## Security
This serves exactly one file per company: the logo the company set on its company details screen. It answers 404 unless the slug is valid, the company exists and is not deleted, the logo is a stored file, the file is a PNG, JPEG or WebP image, and the file belongs to that company. No other stored file is reachable through it. A logo set as a site path (`/something.png`) is a redirect to that path. Cached publicly for 5 minutes.

## Tests
`src/lib/platform/login-access-routes.test.ts`.
