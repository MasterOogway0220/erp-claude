# src/lib/document/content/system.ts

> Content for the two system design pages: architecture nodes and edges, the document chain, the request lifecycle, deep-dive topics and the model grouping for the explorer.

## Why this exists
System-level explanations do not belong to any one module.

## What it does
`architectureNodes`, `architectureEdges`, `documentChain`, `requestLifecycle`, `deepTopics`, `modelGroups`.

## How it works
Each claim was checked against the code or its docs/code explainer: `vercel.json` (region bom1, crons, 60 s/1 GB PDF routes), `src/lib/pdf` (react-pdf `renderToBuffer`; Chromium removed Aug 2026 in c96e8d0), `src/lib/rbac.ts` on master (role enforcement disabled, `companyFilter` fails closed since 4a80a7a), `src/lib/auth/otp-policy.ts` (OTP off unless `OTP_ENABLED=true`, admins exempt, 24 h absolute session), `src/lib/storage/files.ts`, `src/lib/sandbox/`.

## Gotchas and constraints
Diagram grid is 4 columns by 3 rows (`col` 0..3, `row` 0..2). `modelGroups` names must match Prisma model names; unlisted models fall into Other, so a new model still appears.

## Related
`src/app/document/page.tsx`, `system/page.tsx`, `system/deep/page.tsx`, `content.test.ts`.
