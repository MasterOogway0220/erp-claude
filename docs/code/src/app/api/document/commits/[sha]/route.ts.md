# src/app/api/document/commits/[sha]/route.ts

> GET: one commit's message and file list from the history snapshot.

## Why this exists
See [the docs site README](../../../../../lib/document/README.md) for the design.

## What it does
401 without a valid docs cookie, 400 unless `sha` is 40 lowercase hex, 404 if not in the snapshot, else `{ body, files, fileCount }` with `private, max-age=3600`.

## How it works
Lookup in a Map built from `history.json`. `params` is a Promise (Next 16).

## Gotchas and constraints
Reads no database and no git.

## Related
`history-data.ts`, `components/document/history-explorer.tsx`.
