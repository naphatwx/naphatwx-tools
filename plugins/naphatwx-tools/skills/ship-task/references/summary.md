# Summary (on request only)

Run only for `/ship-task <number> summary`. No phase runs it.

1. **Read** `plan.md`, `decisions.md`, `contracts.md`, `research.md` and the `plan/` files the plan links. Skip `log.md`.
2. **Check the code** when the task reached Phase 2 or later: read the changed files (`git diff <target>...HEAD`, plus uncommitted changes). Where the plan and the code disagree, write what the code does.
3. **Write** `tasks/NNN-slug/summary.md` in the shape of [../assets/summary-template.md](../assets/summary-template.md). Replace the whole file on every run.
4. **Reply** with the file path and one line per section written. Change nothing else: not `plan.md`, its status lines, `## Status` or `log.md`.

## Rules

- Write about the feature, not the work. Leave out phase, status, ticks, dates, branch names, open tasks, review findings, test runs and history.
- Leave out IDs (A#, D#, E#, T#). Write the fact the ID points to.
- Leave out struck, replaced or rejected options. Keep only the current answer.
- An open question that still blocks the feature → one line in `## Open questions`. Otherwise leave it out.
- Users and roles: follow the user's guide (`CLAUDE.md` / `AGENTS.md`) for how to name roles. Read who holds what from the permission seeds; never guess.
- A section with nothing to say is left out. Add a section the template lacks only when the feature has a rule set of its own (e.g. `## Import rules`).
- Diagrams in Mermaid: one sequence diagram for the main flow; a state diagram for each entity with 3 or more states.
- Plain words, short sentences, tables for rows of fields. No intro line, no note that repeats a heading.
