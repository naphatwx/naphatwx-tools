# `--evidence`: prove each step

Take an existing plan, find proof that each step was done, put the images in the plan and tick the proven steps. The reader of the exported PDF was not there and trusts every tick, so a missing tick costs little and a wrong one costs a lot.

Read-only by default: look at systems, write only the plan file and one log line. Work on open steps follows "Steps that are still open" below.

`<script>` is `node "${CLAUDE_SKILL_DIR}/scripts/plan-file.mjs"`.

## 1. Find and read the plan

- A path to an `.html` file → that plan.
- A task folder or task number → find the task as `${CLAUDE_SKILL_DIR}/../ship-task/references/task-folder.md` says, then `<task folder>/deploy-plan.html`.
- Nothing → the task the current folder is in (`--find` with no value, same file). No task → ask which plan with AskUserQuestion, and offer the newest files of the repo's deploy-plan folder.
- No plan there → say so and stop. Making a plan is the normal mode.

`<script> read <plan.html>` prints the plan JSON. Don't open the page itself: its images are long base64 text. The plan already holds evidence → `<script> images <plan.html> <folder>` saves its images, so you can look at them.

Then read the project's guide files, and the task folder's log and notes if there is one. They tell you which systems hold the proof and what happened. They are not proof: a note says what someone believed at that time.

## 2. Find the proof

Per step, use what the plan and the guide name: the app's own pages, code review, CI/CD, release or approval records, logs, metrics, saved reports.

- Read-only tools only. Check the live state now, also for a step that has evidence from an earlier run.
- Match the exact thing: the same version, service and environment as the step. A green run of another commit proves nothing.
- A system you can't reach → the step is not proven; name the system in the reason.

## 3. Make the images

Work in a temporary folder outside the repo.

**A page exists** → use the browser tool the session has.
- The site needs a sign-in → open the page, ask the user to sign in there, and wait. Never ask for a password or a code, and never read stored credentials, cookies or tokens.
- Take the part that shows name, status, time and environment. Crop empty space, but keep the part that names the system, or the image could come from anywhere.

**No page** (logs, command output, a tool result) → render the real text as an image: a small HTML file with the text in a `<pre>` (escape `&` and `<`), then a screenshot of it.
- Copy the text as it is. Never make up, change or round a value. Cut only whole lines, and show the cut with `[...]`.
- Put the command or query, the system and the time you read it above the text. The caption says where the text came from.

**Every image:**
- Open it and look at it before you use it: is it the right page, fully loaded, readable, and does it show what the caption says?
- Keep it wide and short. A tall image is made smaller to fit a printed page, so its text gets hard to read: take the lines that matter.
- Two steps with the same proof share one image under one key.
- Look for secrets: tokens, keys, passwords, connection strings, signed links, values in an env-var list. Found one → take the image again without it, or cover it fully with a solid box. Look at the new image again.
- Note personal data (names, emails, phone numbers) and internal addresses for the report. The user decides if they may be shared.

## 4. Give each step one result

| Result | Fields | Notes |
|---|---|---|
| Proven | `done: true`, `evidence` | One or more images, each with a one-line caption. |
| Not proven, or not done | `open` | Why, in one line. Add `evidence` with the current state if it helps. |
| Not due yet, or a rollback that was not used | `open` | Say which: "not due until <when>", "not used, the release was not rolled back". No image needed. |

- The page shows `open` as "Not done: <text>", so don't start it with "Not done".
- Never both `done` and `open` on one step. A step that was `done` in an earlier run and no longer holds → remove `done`, add `open`.
- A step with several parts is proven only when every part is.
- The caption says it when proof is indirect ("The page works, so the setting is on"), or from a later time or another version ("Seen two days after the deploy").
- Ask the user only when a person must decide if something counts as proof, for example: does one approval also cover another? Ask such questions together, and show what you found.
- Change only `done`, `open` and `evidence`. Never add, remove, reorder or reword a step: saved ticks belong to the step's place in the list, and the plan is the record of what was agreed. A step that is wrong → tell the user in the report.

## 5. Save

1. Write the changed plan JSON to the temporary folder.
2. `<script> write <plan.html> <plan.json> <key>=<image file> ...`, one pair per new image (png, jpg or webp). Images already in the plan stay while a step uses them. It fails when a used key has no image, and drops images that no step uses.
3. Open the page in a browser: the proven steps are ticked, every image shows. Print it to PDF and look at every page: no image is cut, and each step's text is on the same page as its first image.
4. Review the layout as step 8b of `SKILL.md` says. Tell the reviewer to report problems, not fix them: the next write puts the template back.
5. The plan is in a task folder → add one dated line to its `log.md`, in the style of the lines there: steps proven out of total, and what is still open. No `log.md` → skip it.

## 6. Report

Keep it short:
- steps done out of total, and the steps newly ticked
- open steps, each with its reason
- weak proof: indirect, or from a later time or version
- personal data or internal addresses in images, and which image
- the layout review: verdict, and each problem not fixed
- the full path of the plan
- how to export: open the file, press **Export PDF** at the bottom right, choose "Save as PDF"

## Steps that are still open

`--evidence` never runs an open step by itself. Being able to do it is not a reason to do it.

**A step needs a test action as proof** (send a test message, create a test record) → do it only when the user asked for that action. Use a non-production target and an item clearly named as a test, and remove the item after.

**The user asks how to do an open step** → give exact steps: where, the names, what to check first, what not to touch. Read those facts from the systems and the code, as for a plan step.

**The user tells you to do an open step** → do only that step, then prove it and update it in the plan (parts 2–5). An earlier step it depends on is still open → say so and ask before you start.

**That step deletes something or cannot be undone** → in this order:
1. Check the target, and who or what uses it.
2. Read what it holds and save a copy in the task folder, or next to the plan if there is none. Leave secret values out of the copy: keep the name and write `<secret, not saved>`.
3. It holds something the user does not know about and that may still be needed → stop and ask.
4. Write down the exact list of names, never a pattern. Record the counts, and the log errors in a time window before the change.
5. Take the "before" image.
6. Run it on that list. Use the system's own safety checks when it has them (a dry run, a lock, a "still in use" check). Stop at the first error and tell the user what was and was not changed.
7. Take the "after" image.
8. Check again after a while that the result lasts, that the counts changed by exactly the number expected, and that the logs show no new errors compared with the time before.
