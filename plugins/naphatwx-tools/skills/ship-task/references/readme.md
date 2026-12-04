# Task README

Phase 5 writes it. `<number> readme` re-writes it at any time, and changes nothing else.

1. **Read** the task's plan files. Skip `log.md` and the status lines.
   - ship-task: `plan.md`, `decisions.md`, `contracts.md`, `research.md` and the `plan/` files the plan links.
   - ship-task-with-speckit: `spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`.
2. **Check the code** when the task reached Phase 2 or later: read the changed files (`git diff <target>...HEAD`, plus uncommitted changes). Where the plan and the code disagree, write what the code does.
3. **Write** `README.md` in the task folder, in the shape of [../assets/readme-template.md](../assets/readme-template.md). Replace the whole file on every run.
4. **Reply** with the file path and one line per section written. On `readme`, change nothing else: no plan file, status line, `## Status` or `log.md`.

## Rules

- The file stands alone. A reader who opens only this file understands what was built, why, and how to use it. No links to the other task files; copy the fact in.
- Write about the feature, not the work. Leave out phase, status, ticks, dates, branch names, open tasks, open questions, review findings, test runs and history.
- Leave out IDs (A#, D#, E#, T#, FR-###, SC-###). Write the fact the ID points to.
- Leave out struck, replaced or rejected options. Keep only the current answer. `## Key decisions` gives the reason, not the options turned down.
- Order goes from general to detailed: concept (what, why, who can do what), task (try it), explanation (how it works, key decisions), reference (data, API, apps, config), troubleshooting (errors, edge cases, known limits). A reader who is not a developer can stop after `## Try it`.
- `## Try it`: where a person reaches the feature (screen path, menu, command, one example call). From the code, or `quickstart.md`.
- `## Errors`: every refusal or error a user can hit, with its cause and what to do next. Read the codes from the code.
- `## Known limits`: what the shipped feature does not do or handle, as the user sees it, including what the plan put out of scope. Not plan risks or mitigations.
- Users and roles: follow the user's guide (`CLAUDE.md` / `AGENTS.md`) for how to name roles. Read who holds what from the permission seeds; never guess.
- A section with nothing to say is left out. Add a section the template lacks only when the feature has a rule set of its own (e.g. `## Import rules`).
- Diagrams in Mermaid: one sequence diagram for the main flow; a state diagram for each entity with 3 or more states.
- Plain words, short sentences, tables for rows of fields. No intro line, no note that repeats a heading.
