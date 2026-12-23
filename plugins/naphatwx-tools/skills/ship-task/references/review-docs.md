# Phase 3 and 5: Review and Docs

## Phase 3: Review

1. **Review per scope and group.** Three fresh **reviewers** per changed scope (`roles.md` → Scope): `standard`, `requirement` and `cleanup`. 3 changed apps, one scope each → 9 reviewers. Start all in one message; if some cannot start yet, start them as others end. Never the instance that wrote the code. It runs the `naphatwx-tools:review-code` skill.
2. **Cross-app check** (main agent; a reviewer sees only its own scope). Give each finding a group, as the reviewers do (`roles.md` → Reviewer):
   - Shared contracts match on both sides: fields, types, names.
   - Names that cross apps (queues, topics, events, routes, permissions) match and follow the guide's naming rules.
   - Env vars and config flow through every layer that needs them.
   - The same new helper, component or type added in two or more scopes → one `cleanup` finding: one shared copy, with its place.
   - The profile's `Cross-app checks`.
   - Every A# and E# in `plan.md` has code behind it (`tasks.md` cites them). No code → `requirement`. Tests come in Phase 4.
   - Every `(rule: …)` decision in `decisions.md` still holds in the code, and every Rules check line is now settled.
3. **Collect all findings first.** Drop the ones that are wrong, and say why. Merge repeats: the same problem from two reviewers is one finding, `requirement` before `standard` before `cleanup`. Number them again per scope, because each reviewer starts at 1.
4. **Fix every `standard` and `cleanup` finding in one batch**, without asking. Send each scope's findings to its owner, `MODE: fix`, all at once. Code an open `requirement` finding covers waits for its answer. A cleanup that puts code in a shared folder: the owner of that folder goes first, the scopes that use it after; no scope covers the folder → add it to one owner's folders. A cleanup its owner reports as changing behavior becomes a `requirement` finding. Then **re-review only the fixed parts**, with one fresh reviewer per fixed scope (`MODE: re-review`). No gate runs here; Phase 6 covers the fixes.
5. **Tell the user every `requirement` finding. Fix none of them yet.** Auto mode: the decider picks one of the three answers below for each, marked `(auto)`, and the flow goes on. One numbered list: the finding, file:line, what the plan says, what the code does, the fix you suggest. Wait for an answer to each:
   - Fix → its owner, `MODE: fix`, then a fresh re-review of that part.
   - The plan changes → Phase 1 for that part (update `plan.md` and `decisions.md`), then back here.
   - Keep as is → note it under `## Status`.
6. Report: findings per scope and group, fixed, dropped or left to the user, with the reason.
7. **Extra review tracks** from the profile: start them beside step 1. Relay their questions to the user one at a time. Approved work runs after Phase 3, apart from the fix batch.

## Phase 5: Docs

Main agent. Skip a step the profile does not list.

1. **Project docs** (the profile's `Docs`): update the existing `<area>` folder the feature belongs to. Create a new one only for a truly new area. Follow the guide's doc rules (diagrams, decision records). Write one decision record per `[ADR]` decision in `decisions.md`, from its `why` and `rejected` lines.
2. **User docs** if the profile lists them. A page that needs new code goes to the owner of its scope. Run the user docs `after edit` command when it is set.
3. **Task README**: write `<tasksDir>/NNN-slug/README.md` (`readme.md`). Always runs.
4. **Final summary**, in chat:
   - What was built.
   - Files changed, per scope.
   - Tests written, review results.
   - What is left to try by hand.
   - The plan's `## Release & rollback`, checked against what was built.
   - Steps the profile turned off (no integration tests, no docs path, ...).

Set the `plan.md` status line to `Phase: 6`. Phase 6 starts when the user is ready to leave draft or merge; ask if it is not clear. Auto mode: start it now.
