# src/lib/document/data/milestones.ts

> Hand-written milestones that split the git history into readable phases for the /document/history timeline.

## Why this exists
The history page is meant for people who will never read a commit log: the
business owner, a new developer, a future buyer of the product. Six hundred
commits grouped only by date would tell them nothing, and a script cannot write
"uploads had been silently lost on Vercel, now they live in the database". So
the phases and their plain-language summaries are written by a person (or an
agent) who has actually read the commits, and kept in this file so they survive
every re-run of the history script.

## What it does
Exports `milestones: MilestoneDef[]` (type in `src/lib/document/history.ts`),
oldest first. Each entry has:

- `id`: stable kebab-case key, used in URLs and anchors on the history page.
- `title`: short, plain.
- `lastCommit`: hash prefix (10 characters) of the **last** commit that belongs
  to this milestone, inclusive.
- `summary`: two or three plain paragraphs: what the system could do by the
  end, what changed, notable defects fixed.
- `highlights`: four to eight short lines.

## How it works
`groupCommits()` in `src/lib/document/history.ts` walks the commit list in
`git log --reverse --no-merges --date-order` order. A milestone claims every
commit after the previous milestone's `lastCommit`, up to and including its
own. There is no `firstCommit`: boundaries are defined only by end points, so
milestones can never overlap or leave a gap between them.

If a `lastCommit` is not found in the snapshot (for example it was rebased
away), that definition is skipped and its commits fall into the next one.

Commits after the final `lastCommit` are not lost. `scripts/document/build-history.ts`
groups them into automatic placeholder milestones titled "Work from
<date>", split wherever two commits are more than seven days apart, shown on
the page as not yet summarised.

### Adding a milestone after new work
1. Run `npx tsx scripts/document/build-history.ts` to refresh the snapshot.
   New commits appear as "Work from <date>" placeholders.
2. Read those commits (`git log --reverse --no-merges --date-order <last>..`).
3. Append a new entry here with `lastCommit` set to the newest commit you are
   covering (`git rev-parse --short=10 <sha>`). Do not edit older entries'
   boundaries unless you mean to move commits between phases.
4. Re-run the script and commit both this file and the regenerated JSON.

## Domain notes
The summaries use the trade's terms (MTC, TPI, NB, heat, L1/L2/L3); the history
page renders them as plain text, and the glossary at /document/glossary explains
them.

## Gotchas and constraints
- The 18 milestones written on 2026-12-05 cover all 632 non-merge commits on
  `master`, from 4a6a9dd (11 Feb 2026) to 3553090 (5 Dec 2026).
- Order matters: entries must be in the same order as their `lastCommit`s in
  the log, or a later definition will find its end before its start and be
  skipped.
- No em dashes and no emoji in the strings (frontend rules for UI copy), and
  never an email address.
- Summaries must come from reading the commits. Do not describe a feature here
  that the commits do not show.

## Related
- `src/lib/document/history.ts`: `MilestoneDef`, `groupCommits()`.
- `scripts/document/build-history.ts`: reads git and writes the JSON snapshot.
- `src/lib/document/data/history.json`: the generated snapshot.
