# src/lib/document/content/design/design.test.ts

> Validates every module design file: diagram shape and the commits each change theme claims.

## Why this exists
Diagram and theme content is hand-written; this catches the mistakes that would make a diagram render wrongly or a timeline lie.

## What it does
For every `*.ts` in the folder (loaded with `import.meta.glob`, so unregistered files are checked too): file named after its slug; slug is a documented module; each diagram has 3 to 14 boxes on a 5 x 5 grid with unique ids, no two in one cell, a plain explanation each, and edges that name real boxes; every theme commit prefix is at least 7 characters, exists in `data/history.json`, is tagged with this module, and is claimed by only one theme. Also checks every file is registered in `index.ts`.

## How it works
Plain loops over the data with descriptive assertion messages.

## Gotchas and constraints
It does not require every commit of a module to be in a theme: unclaimed commits are shown as "Other changes" by design, so new work never breaks the build.

## Related
`index.ts`, `content/types.ts`, `data/history.json`.
