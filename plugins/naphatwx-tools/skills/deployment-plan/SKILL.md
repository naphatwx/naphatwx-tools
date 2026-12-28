---
name: deployment-plan
description: Build a production deployment plan as a clickable HTML checklist (merge into the default branch, cut a version, deploy it to production, then Post-deploy and Rollback steps) from a GitLab MR, a branch, a spec or a described release. With `--evidence` it takes an existing plan, finds proof that each step was done, puts the screenshots in the plan and ticks the proven steps, ready to export as PDF. Use when the user says "deployment plan for this MR", "what do I need to do before and after deploy", "add evidence to the deployment plan", "find evidence of each step" or "attach images to the release plan". It never deploys or changes anything by itself. Post-deploy service checks are naphatwx-tools:smoke-test.
argument-hint: "<MR url | !iid | branch | spec path | description> | --evidence [plan path | task folder | task number]"
allowed-tools: Bash(git status:*) Bash(git diff:*) Bash(git log:*) Bash(git rev-parse:*)
---

# Deploy Plan

A deploy plan always means: merge the change into the default branch (`master` or `main`), cut a version, then deploy that version to production. Never ask which branch, env, promotion path or scope.

<!-- other-tools:start (synced from theme/other-tools.md, do not edit here) -->
**Not in Claude Code** (Codex, Antigravity CLI, Kiro)? Read this skill, and every file it points to, this way:

- `ARGUMENTS` placeholder not filled in → it is the text the user gave with this request, or empty when there is none.
- `CLAUDE_SKILL_DIR` placeholder not filled in → it is the folder that holds this `SKILL.md`. Put in its full path before you run a command or pass the path on.
- `<plugin>:<name>` is the `<name>` skill, and the Skill tool is your own way to run a skill. No such way → read `<name>/SKILL.md` in the folder next to this skill's folder and follow it. Not there → tell the user which skill to install, and stop if the step needs it.
- AskUserQuestion is your own tool for asking the user. None → ask in chat and wait for the answer.
- `Explore` is a read-only search sub-agent, `general-purpose` one that can use every tool. You can't start a sub-agent, or you are one → do its work yourself with the same prompt, one after the other, and say so in the reply. SendMessage can't reach a sub-agent → start a new one with the same brief.
- The sandbox blocks the network, a browser or a folder → ask the user to allow it. Never report the block as a result of the work.
<!-- other-tools:end -->

## User Input

```text
$ARGUMENTS
```

- `--evidence [plan path | task folder | task number]`: prove the steps of an existing plan. Follow the `--evidence` section below, not steps 1–9.
- MR URL or `!iid`: get the diff: run `naphatwx-tools:get-mr-diffs` with the Skill tool. The MR's own target branch does not change the plan.
- Branch name: `git diff --stat <default>...<branch>`, then `git diff` on the files that matter.
- Spec path, task folder or task number: read the spec or task files, then the code they point to.
- Description only: use it as the source. Mark every step you could not confirm in code as `"check": true`.
- Nothing given: use the current branch against the default branch.

## `--evidence`: prove the steps of an existing plan

Read `${CLAUDE_SKILL_DIR}/references/evidence.md` and follow it. In short: read the plan, find proof of each step with read-only tools, add images and captions, tick only what is proven, say why the rest is open, save, report.

- It may read any system the project uses, write the plan file and add one line to the task's log. Nothing else.
- It never runs an open step by itself. The user tells you to do one → do only that step, as `evidence.md` says.

## Core rule: the code is the source

Every step, command, value, log line and table name comes from something you read: the code, the migrations, the scripts, the repo's docs, or a read-only tool result. Never from a tool's default, habit, or the generic table in step 3.

Why: a plan that looks right but names the wrong table or the wrong order fails in the middle of a deploy, when there is no time to check. A step you could not trace to a source is marked `"check": true`, not guessed.

## Rules

- **Read the repo's guide files first** (`CLAUDE.md`, `AGENTS.md`, `CONTRIBUTING.md`, deploy or runbook docs). Their deploy steps, tools and names win over this skill. A step needs a fact they don't give (the env-var or feature-flag tool, the migrations table), the code doesn't show it and no read-only tool answers it (step 5) → ask the user. Never guess.
- **Plan only** (without `--evidence`). Never run a migration, set an env var, deploy, or call a write tool. Read-only tools are fine and expected (step 5).
- **Short by default.** Each step is one line. Add `detail` only when the step cannot be done without it: a value, a warning, a side effect. At most 2 short sentences. No filler, no restating `text` or `source`.
- **Steps are actions.** Start each with a verb: "Run", "Set", "Check", "Tell". One action per step.
- **Secrets never appear in plain text.** Name the env var, never its value.
- **No filler text.** Add only the parts this skill lists. No intro line, subtitle, legend or note that repeats a heading or explains what the page shows. No extra section or example block the user did not ask for.

## 1. Scope and target

- Scope: the MR, branch or spec the user gives. Plan for that change only.
- Target: the default branch (read it from `git symbolic-ref refs/remotes/origin/HEAD` or the GitLab project), then production.
- Next version: read the repo's release mechanism: version tags (`git tag --sort=-v:refname`), a release script, a CI release job, a changelog. Name the version it will cut. If none is found, write the step with `<next>` and mark it `"check": true`.
- Other changes: if the default branch will receive more than the user's change (for example, the MR targets `develop` and `develop` holds other merges not yet in the default branch), add one `notes` line: the count of other MRs or commits, and the risky ones (migrations, new env vars). No steps for them, no question.

## 2. Get the change

Collect:
- the list of changed files and their diffs
- the MR title, description and linked spec, if any
- the apps or services the change touches (`apps/*`, `services/*`, compose or manifest names)

## 3. Read the code behind each change

Find each item below in the diff. Then read the code it touches, not only the diff lines. The right column says where to look, not what to write.

| Look for | Read before you write a step |
|---|---|
| New or changed DB migrations | The migrate config: tool, schema, migrations table (the repo may use its own, not the tool's default such as golang-migrate's `schema_migrations`). Who runs them: the pipeline, a job, or the app at boot. What each down file deletes. |
| New env vars or config keys (`process.env`, `os.Getenv`, config loaders, `.env.example`, catalog files) | The loader: required or optional, the default, what the app logs or does when it is missing. Whether it is a shared/global key or per app. |
| Removed or renamed env vars | Every reader of the old name. The old key is removed only once nothing reads it. |
| Feature switches, flags or toggles | Where the switch lives (a table the release seeds, or an outside flag service), and its default. |
| Deploy manifests, Dockerfiles, Terraform, Helm, CI files | What the pipeline builds and applies, and in which order. |
| New queues, topics, exchanges, buckets, cron or scheduled jobs | The code or infra that creates them. |
| API changes: removed fields, new required fields, new routes | Who calls them, so the deploy order is right (server before client). |
| Dependency or runtime version bumps | The build target arch. |
| Data backfills or one-off scripts | The script, its args, and whether the new code needs it before or after start. |
| Permissions, roles, auth, CORS | Where roles are seeded or granted. |
| Cache keys or cache shape | The key prefix and the TTL. |
| User-facing changes | The changelog or announcement to link. |

Write each command with the exact names you read. When a step says "check the logs", quote the exact log line from the code (`log.Info("...")`), not "check for warnings".

## 4. Build the steps

### Timing: can this be done at this phase?

Ask this of every step. Anything the release adds (a feature switch, a page, an RPC, a route, a table, a column, a log line) does not exist before the deploy. Never check it in Pre-deploy. Check it in Post-deploy, right after the deploy step it depends on.

Pre-deploy holds only what must exist before the new code starts: env vars the new code needs at boot, outside resources it calls, a snapshot, a heads-up.

### Fixed steps

- Pre-deploy always starts with these two steps, in this order:
  1. "Merge into `<default branch>` and check its pipeline is green". Name only the default branch, never the path through `develop` or `staging`: how the change gets there is the team's process, not a plan step. Already merged → keep only the pipeline check. No pipeline in the repo → drop the check.
  2. "Cut version `<next>`", with the command or job you found in step 1 in `cmd`.
- Deploy phase: "Deploy `<version>` to production", one step per service in dependency order (server before client, workers after the schema they read).

### Common steps: only when they apply

These are not always added. Add each one only when it applies to this change and can be done as written.
- Pre: the people who must know are told (only for a change with downtime, risk, or users who will notice).
- Post: the deployed version matches the release; the health check passes; logs show no new errors for the services touched (quote the log lines to watch).
- **Smoke test: only when the repo has smoke coverage for this change.** Grep the repo's smoke-test folder (for example the one the `naphatwx-tools:smoke-test` skill writes) for the spec folder name, the feature name, the RPC or the page. If a smoke file covers it, add one step that runs that file. No coverage → no smoke step. Never add a generic full-suite run.

### Rollback

1. If the change has a feature switch, the first rollback step is to turn it off. It is the fastest and loses no data.
2. If the release has migrations, read how the app runs them at start:
   - If the app runs `migrate up` at boot (golang-migrate and others), the old image fails to start when the DB version is ahead of its files ("no migration found for version N").
   - So run the down migrations with the NEW image first, then deploy the old image.
   - For each down file, say what data it deletes (the table, the columns, the seeded rows).
3. Then redeploy the previous version tag to production. No earlier version tag → revert the merge commit instead.
4. Say plainly if a step cannot be undone.

## 5. Resolve "check" items with read-only tools

Before you ask the user, try to answer each `check` item with a read-only tool you have. Turn the answer into a concrete step, or drop the step if it is already done.

Examples:
- The config / env-var platform's tool, if the repo has one: whether the key is already set for the service in that env. "Check the key exists" becomes "Set FOO_URL on api" or goes away.
- The feature-flag service's tool, if the repo has one: whether a toggle already exists.
- GitLab MCP (any server name works): the default branch; the latest version tag; the pipeline status of the merge commit.
- A read-only SQL tool: the current migration version in the migrations table you found in step 3.

Use read-only operations only. Read a tool's input schema first when it has one. Keep `check: true` only when no tool can answer.

## 6. Re-read every step

Before you show the plan, check each step against the Rules and steps 3–5 (source, timing, exact names, rollback, check items, smoke, fixed steps, length) and fix what fails.

## 7. Confirm gaps

Ask only about steps still marked `"check": true` that no read-only tool could answer. If no such step is left, skip this step.

Wait for answers. If the user says go on, keep those steps marked `check`.

## 8. Write the HTML

1. Pick the path: find the task folder as `${CLAUDE_SKILL_DIR}/../ship-task/references/task-folder.md` says.
   - A task → `<task folder>/deploy-plan.html`.
   - No task → `deploy-plans/<YYYY-MM-DD>-<slug>.html` at the repo root, unless the repo already has a place for deploy docs.

2. Updating a plan made earlier → use the old file's path (keep its name and date), and read its plan JSON first: `node "${CLAUDE_SKILL_DIR}/scripts/plan-file.mjs" read <plan.html>`. Keep its `id` (the ticks are saved in the browser under it), and the `done`, `open` and `evidence` of each step that did not change.
3. Write the plan JSON below to a temporary file, then `node "${CLAUDE_SKILL_DIR}/scripts/plan-file.mjs" write <plan.html> <plan.json>`. It fills the newest template and keeps the images the steps still use. Never edit the page by hand: the next update puts the newest template over it.

```json
{
  "id": "mr-123-production",
  "title": "Release !123 · add deploy status",
  "env": "production",
  "source": "https://gitlab.example.com/my-group/my-project/-/merge_requests/123",
  "createdAt": "2026-10-08T03:00:00Z",
  "services": ["api", "web"],
  "order": "api, then web",
  "notes": ["Migration 0042 down drops deploy_status. Take a snapshot first.", "master also gets 4 other MRs from develop, incl. migration 0041 and new env var FOO_URL."],
  "phases": [
    {
      "key": "pre",
      "title": "Pre-deploy",
      "steps": [
        { "text": "Merge into master and check its pipeline is green" },
        { "text": "Cut version v1.86.0", "cmd": "scripts/release/cut.sh 1.86.0", "source": "scripts/release/README.md" },
        {
          "text": "Set DEPLOY_STATUS_TTL on api",
          "detail": "Required at boot; api exits without it.",
          "tag": "env",
          "risk": "high",
          "source": "apps/api/config.go",
          "check": false
        }
      ]
    },
    { "key": "deploy", "title": "Deploy", "steps": [{ "text": "Deploy v1.86.0 of api to production" }, { "text": "Deploy v1.86.0 of web to production" }] },
    { "key": "post", "title": "Post-deploy", "steps": [] },
    { "key": "rollback", "title": "Rollback", "steps": [] }
  ]
}
```

- `id`: stable and unique per plan. The page saves ticks in the browser under it, so a reopened page keeps its ticks.
- `notes`: only what changes how you deploy. Keep it short.
- `phases`: `pre`, `deploy` and `post` are required. Add `rollback` when there is a way back.
- Step fields: `text` is required. `detail`, `cmd`, `tag` (`db`, `env`, `infra`, `flag`, `api`, `data`, `comms`, `check`), `risk` (`high` only), `source` and `check` are optional.
- Step fields that only `--evidence` adds:
  - `done`: `true` when the step is proven. The page opens with it ticked; a tick the user changes by hand after that wins.
  - `open`: why the step is not done, shown as "Not done: ...". The page opens with it unticked; a later tick by hand wins here too, and hides the line.
  - `evidence`: `[{ "image": "<key>", "caption": "..." }]`. The images sit once each in the page's `IMAGES` map (key → base64 data URI), so steps can share one and the file works offline.

## 8b. Review the layout (always)

- Follow `${CLAUDE_SKILL_DIR}/references/layout-review.md`: one fresh `general-purpose` sub-agent per HTML file this run wrote, all in parallel. Each opens its file in a browser and fixes broken layout.

## 9. Report

Reply with:
- the default branch, the version to cut and the order of deploy
- the number of steps per phase, and the high-risk ones
- the steps still marked `check`
- the layout review: files reviewed, count per verdict, and each problem not fixed
- the full path of the HTML file
