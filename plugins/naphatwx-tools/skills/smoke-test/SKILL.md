---
name: smoke-test
description: Check after a deploy that every service in a real flow still reaches the next one, using a no-op probe. Use when the user says "smoke test staging" or "set up a smoke test". Checks service links and env vars, not the UI; for browser tests use naphatwx-tools:e2e-test.
argument-hint: "setup [flow ...] | run [<env>] [flow ...] [--spec <spec>]"
allowed-tools: Bash(git status:*) Bash(git diff:*)
---

# Smoke Test

A smoke test answers one question after a deploy: **can every service in a real flow still reach the next one, with the right config?**

It does this with a **simulation probe**. One API/RPC call sends a marked message down the real path, through the real clients, transports and credentials. Every service records that it got the message and which env vars it used, passes it on, and skips the real side effect. A runner script in the repo triggers the probe and checks each hop from outside.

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

- `setup [flow ...]`: build the probe for these flows, or ask which flows.
- `run [<env>] [flow ...] [--spec <spec>]`: run the probe on `<env>` for all flows, or only for the named ones. `<env>` and the spec may come from `scripts/smoke/.env` (`SMOKE_ENV`, `SMOKE_SPEC`); an argument wins.
- `--spec`: the spec this deploy check belongs to (its spec folder name, from any spec tool). Give it when the request names a spec or the work belongs to one.
- No mode given: if `scripts/smoke/flows/` exists in the repo, use `run` on the default non-production env (R1). Otherwise use `setup`.

## Rules

- **Read the target repo's guide files first** (`CLAUDE.md`, `AGENTS.md`, `CONTRIBUTING.md`, per-app guides). Their naming, permission, routing and "who edits what" rules win over this skill. If the repo routes app edits to specialist agents, send the code changes to them. A step needs a fact they don't give (the services, how they talk, the probe route) and the code doesn't show it → ask the user. Never guess.
- **No real work on the smoke path**: no business writes, no notifications, no real builds, no git writes (`${CLAUDE_SKILL_DIR}/references/probe-contract.md` → Safety rules).
- **Secrets never appear in plain text**, not in code, flow files, reports or chat. Only env var names and `sha256:<8 hex>` are shown.
- **One HTML report per run.** Never hand over raw logs instead of it.
- Never run `run` against a production environment unless the user named it for this run.
- **No filler text.** Add only the parts this skill lists. No intro line, subtitle, legend or note that repeats a heading or explains what the page shows. No extra section or example block the user did not ask for.

---

## Setup mode

### S1. Quick map (main agent, cheap)

Without deep reading, list:

- **Services**: compose files, `apps/*`, `services/*`, k8s or Terraform service names, each with its stack.
- **Links**: queue names, HTTP/gRPC clients, CI triggers, webhook or callback routes, outside API clients. Grep for client constructors and the queue/exchange/route constants.
- **Candidate flows**: chains of 3 or more services that a real user action starts, for example "create thing: web → api → queue → worker → CI → git host → api callback".

Show the services and the candidate flows. Ask which flows to cover with AskUserQuestion (multi-select). If `setup` named flows, skip the question.

If `scripts/smoke/flows/<flow>.json` already exists, read its `mapVersion`. Re-explore that flow only if `git diff --name-only <commit> HEAD -- <paths>` lists a change. Otherwise reuse the saved map.

### S2. Explore: one sub-agent per flow, in parallel

Spawn one `Explore` sub-agent per flow that needs exploring, **all in one message**, with the prompt in `${CLAUDE_SKILL_DIR}/references/explore-agent.md`. Each one returns a hop table: the transport, the send and receive code, the wire names, the env vars used, where the data lands, how to see the hop from outside, the branch point, and auth.

### S3. Design and confirm

Merge the tables, as `${CLAUDE_SKILL_DIR}/references/explore-agent.md` → Merging describes. Then show the user:

1. One diagram per flow: the hops, with the real transport on each arrow. Use ASCII in chat.
2. The probe design, following `${CLAUDE_SKILL_DIR}/references/probe-contract.md`:
   - the entry RPC/route
   - the shared store
   - the marker on each transport
   - the branch point in each service
   - the choice for outside systems (no-op CI job, read-only call)
3. Files to change per service, plus one-time manual steps (for example "create the no-op CI job", "issue a smoke token").
4. Every gap the agents reported, as a question.

**Wait for the user's confirmation before writing code.**

### S4. Build

1. **Probe code** in each service, following `${CLAUDE_SKILL_DIR}/references/probe-contract.md`. Use the repo's own patterns:
2. **Runner** in `scripts/smoke/` (layout in `${CLAUDE_SKILL_DIR}/references/flow-map.md`):
   - Copy `${CLAUDE_SKILL_DIR}/assets/run.mjs` and `${CLAUDE_SKILL_DIR}/assets/report-template.html` unchanged. Run mode copies them again on every run (R1).
   - Copy `${CLAUDE_SKILL_DIR}/assets/README.md` to `scripts/smoke/README.md` unchanged: how teammates run it and read failures.
   - Write `envs.json`, using the base URLs the repo's config files show for each env. Ask for any you cannot find.
   - Write one `flows/<flow>.json` per flow, filled from the hop table, with `mapVersion`.
   - Add `scripts/smoke/results/` and `scripts/smoke/.env` to `.gitignore`. Write `scripts/smoke/.env.example` with `SMOKE_ENV=` and `SMOKE_SPEC=`, no values.
3. **How to run**: add a short section to the repo's README or contributor guide. It names the command, the env vars the runner needs (`SMOKE_TOKEN` and others, names only) and the one-time manual steps, and links `scripts/smoke/README.md`.
4. Run the repo's normal build and lint for each changed service, the same way its guide says to run them.

### S5. Prove it once

If a local or dev environment is up, run `node scripts/smoke/run.mjs <env>`.

A failure here is usually a wrong flow map or a missing marker. Fix it, then run again.

Report:
- the files changed per service
- the manual steps still open
- the report path

---

## Run mode

### R1. Preconditions

- `scripts/smoke/envs.json` and `flows/*.json` exist. If not, say "run `/naphatwx-tools:smoke-test setup` first" and stop.
- Copy `${CLAUDE_SKILL_DIR}/assets/run.mjs` and `${CLAUDE_SKILL_DIR}/assets/report-template.html` over `scripts/smoke/`, unchanged, on every run, so the runner and the report are the plugin's newest. Never run an old copy as it is. List the files the copy changed (`git status`) in the reply.
- `<env>` (argument, else `SMOKE_ENV`) is a key in `envs.json`. If not, list the known envs and ask.
- No env given anywhere → use the repo's shared non-production env from `envs.json` (a dev or staging key), and say which.
- The auth env vars named in the flow files are set. Check the names only, never print values. If any are missing, list them and stop.
- **Deployed?** If the services expose a version or health endpoint, read it and say which version is under test.

### R2. Run

```bash
node scripts/smoke/run.mjs <env> [flow ...] [--spec <spec>]
```

- One report folder per spec, no timestamps: `scripts/smoke/results/<spec>/smoke-report-<env>.html`, or `results/_adhoc/` with no spec. Each env keeps one report there; its next run replaces it. `--out <dir>` overrides the folder.

### R3. Read the report and sum it up

Open the HTML file named on the last line of the output (`report: <path>`). For each failed flow, find the first failed hop and give a likely cause from its detail, using the "When it fails" table in `scripts/smoke/README.md`. The first call fails with `fetch failed` → rule out your sandbox first: run again with network access.

Then review the report's layout with `${CLAUDE_SKILL_DIR}/references/layout-review.md` (one fresh `general-purpose` sub-agent). The report is built from the plugin's template, so it reports problems and doesn't patch the file.

Reply with:
- the overall status
- one line per flow, with the hop chain
- every failed hop, with its likely cause
- the layout review verdict and each problem found
- the full path of the HTML report

---

## Worked example

Flow `thing-create`:
- web → api: HTTP
- api → RabbitMQ: `<object>.<verb>.exchange`
- RabbitMQ → worker: the consumer
- worker → Jenkins: a no-op job with `SMOKE_PROBE_ID`
- Jenkins → GitLab: a read-only project `GET`
- Jenkins → api: the callback

The probe:
- Entry and shared store: `smoke/probes` on api.
- api and the worker report their hops and their `RABBITMQ_*` / `JENKINS_*` env vars to the store.
- The runner also checks the queue's consumer count through the RabbitMQ management API, and the Jenkins build through the Jenkins API.
