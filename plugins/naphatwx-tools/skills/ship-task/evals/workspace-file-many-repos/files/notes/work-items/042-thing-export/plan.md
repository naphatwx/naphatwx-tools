# 042 · Thing export
- Phase: 1 · Apps: my-app, my-worker, my-api · Target: not known yet · Next: say "implement"
- Branch: not cut yet · Updated: 2026-03-02
- Files: [tasks.md](tasks.md)

## Goal
- A user can export things as a CSV file.

## Status
- Phase: 1, at the plan stop
- Done: plan
- Open: none
- Next: say "implement"

## Accept
- **A1 Export (new):** A user can download every thing as a CSV file.

## Changes per app
- my-worker (another repo):
  - `export.js` (new) — builds the file
- my-app (this repo):
  - `export-button.js` (new) — starts the export
- my-api (another repo):
  - `export.js` (new) — the export endpoint
