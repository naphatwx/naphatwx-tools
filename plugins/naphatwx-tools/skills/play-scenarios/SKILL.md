---
name: play-scenarios
description: Play a feature's use-case scenarios by hand on the real running app, in the same framed layout as the mock UI. Each pick creates new data through the app's API, signs in as the scenario's role and opens the screen; mark Pass / Fail. A scenario with no screen (API, MCP, job) gets a prompt for your AI agent; the agent plays it on the local app and records each call and its Pass / Fail. Works on any project. Use when the user says "play the scenarios on my local app" or "test this spec folder by hand". Manual testing only; the mock with fake data is naphatwx-tools:generate-mock-ui, automated browser tests are naphatwx-tools:e2e-test.
argument-hint: <plan-folder | spec-folder | task number> [base-url] [app-repo-path]
---

# Play Scenarios

Play each scenario of a feature on the running app, by hand. The page looks like the mock UI's index: one block per **use case**: a list of its **scenarios** on the left, the picked one in a 16:9 frame on the right. The picked scenario opens in the list and shows its details (Result, How to play, What you should see). The difference: the frame is the real app, and each pick first **seeds** new data for that scenario by calling the app's API.

The page shows the same tree as every skill that reads `use-cases.js`: use cases in `USE_CASES` order, each with its scenarios in `SCENARIOS` order, same ids. The picked scenario's title shows its kind (`basic`, `alternate`, `exception`). Badge order in a scenario row: status → surface → title → kind → core → refs. Each scenario has a small surface tag:

| Surface | Who plays it | How |
|---------|--------------|-----|
| `ui` | you, by hand | the real screen in the frame |
| `mcp` | your AI agent | calls the app's MCP tools |
| `api` | your AI agent | calls REST or gRPC directly (`curl`, `grpcurl`) |
| `job` | your AI agent | runs the job's command |

A **core** scenario (`"core": true` in `use-cases.js`: play it first) shows a solid **Core** pill in the list and in its heading. The Results line shows core results apart ("Core: 18/20 pass").

A scenario with **no screen** shows in its frame a **prompt** for the agent (▶ Seed fills in the ids of new data) and the **recorded calls** of the agent's last run: each request and the response as returned. The agent writes its Pass / Fail to `results.js`, which the page reads, and a report to `ai-results.md`.

The use cases and scenarios are not written here. They live in `<plan>/use-cases.js`, written by the `naphatwx-tools:generate-use-case` skill. This skill reads that file directly, never another skill's output, and only adds how to play each one on the real app.

It is generic: it needs a way to start the app, a health URL and an HTTP API. It needs no seed framework, no database access and no change to the app's code, except a dev login route when the app has none (step 3).

```
<plan>/use-cases.js        USE_CASES + SCENARIOS (generate-use-case); read-only here
live/
├── README.md
├── index.html
├── live.js                LIVE_CONFIG (app, API, pre-test, login) + LIVE_PLAY (seed, url, role, steps, prompt per scenario)
├── results.js             PLAYED_RESULTS: what the AI recorded for the no-screen scenarios (status, note, calls)
├── ai-results.md          the AI's report on those scenarios: how it ran, results table, FAILs
├── server.mjs
├── .env.example           every secret key the play needs, with where to get it; no values (committed)
├── .env                   the user pastes the values here (git-ignored, never served, never read by the agent)
├── .gitignore
└── seeds/
    ├── lib.mjs
    └── <name>.mjs         one seed per kind of data a scenario needs; ends by printing {"url": "/...", "values": {...}}
```

`${CLAUDE_SKILL_DIR}/assets/` already has this working against a stand-in app (`assets/preview/`): copy it and fill it in, don't rebuild it. Its index reads `../use-cases.js`, which is `${CLAUDE_SKILL_DIR}/use-cases.js` (preview data only; never copy it).

<!-- other-tools:start (synced from theme/other-tools.md, do not edit here) -->
**Not in Claude Code** (Codex, Antigravity CLI, Kiro)? Read this skill, and every file it points to, this way:

- `ARGUMENTS` placeholder not filled in → it is the text the user gave with this request, or empty when there is none.
- `CLAUDE_SKILL_DIR` placeholder not filled in → it is the folder that holds this `SKILL.md`. Put in its full path before you run a command or pass the path on.
- `<plugin>:<name>` is the `<name>` skill, and the Skill tool is your own way to run a skill. No such way → read `<name>/SKILL.md` in the folder next to this skill's folder and follow it. Not there → tell the user which skill to install, and stop if the step needs it.
- AskUserQuestion is your own tool for asking the user. None → ask in chat and wait for the answer.
- `Explore` is a read-only search sub-agent, `general-purpose` one that can use every tool. You can't start a sub-agent, or you are one → do its work yourself with the same prompt, one after the other, and say so in the reply. SendMessage can't reach a sub-agent → start a new one with the same brief.
- The sandbox blocks the network, a browser or a folder → ask the user to allow it. Never report the block as a result of the work.
<!-- other-tools:end -->

## How it works

Flow diagrams: [README.md](README.md).

## User Input

```text
$ARGUMENTS
```

**Expected format:** `<plan-folder | spec-folder | task number> [base-url] [app-repo-path]`

- Plan folder (has `overview.html`, from the `naphatwx-tools:design-feature` skill) → `<plan>` is the plan folder. Write `<plan>/live/`.
- Spec folder only (a task folder is one) → `<plan>` is `<spec-folder>/plan/`. Write `<plan>/live/`.
- A task number, or no plan or spec folder → find the task folder as `${CLAUDE_SKILL_DIR}/../ship-task/references/task-folder.md` says. A task → `<plan>` is `<task folder>/plan/`. No task → ask for the plan or spec folder.
- `<plan>/use-cases.js` missing → run the `naphatwx-tools:generate-use-case` skill with the Skill tool, with the same input, first. Never write use cases or scenarios here.
- Check it first: `node ${CLAUDE_SKILL_DIR}/../generate-use-case/scripts/check.js <plan>/use-cases.js --strict`. Errors → fix them through `naphatwx-tools:generate-use-case`. A scenario with `"source": "spec"` was never traced in the code: run `naphatwx-tools:generate-use-case` in verify mode first.
- No base URL → read the app's dev config (compose file, `package.json` dev script, `.env`) for its local web port, or ask once with AskUserQuestion.
- No app repo path → the repo that holds the plan folder, when it has the app; otherwise ask once.

## Hard Rules

1. **Local only.** `server.mjs` listens on localhost and refuses a non-local `base` unless the user passes `--allow-remote` for a dev environment they own. Never point it at staging or production.
2. **Seeds call the app's API only.** No SQL, no database client, no app internals: the API applies the app's own validation, permissions and events, so seeded data looks like real data.
3. **Writing scenarios get new data on every pick** (`unique(name)`); shared and read-only data uses `ensure()` (find, create if missing). A seed never deletes.
4. **Every seed ends with one JSON line** `{"url": "/...", "values": {...}}`: the path to open relative to `base`, and every value the seed makes at run time that a step or prompt needs (ids, names, authors: `{"ownerId": 1204, "ownerName": "owner-k3x9"}`). `live.js` never hardcodes them; steps and prompts write them as `{key}` tokens, and the page fills them in after each seed.
5. **Commands come from `live.js` only.** The server reads them by scenario id; the page never sends one. Keep the `X-Play` header check: it stops other sites from triggering a pick.
6. **Secrets live only in `live/.env`.** The agent writes `.env.example` (keys, no values) and never reads, prints or writes `.env`; `live.js`, seeds and output name keys, never values. `.env` stays git-ignored (`.gitignore` next to it), the server never serves a dotfile, and it hides every `.env` value and credential in output shown on the page.
7. **Same host name as the app** (`localhost` or `127.0.0.1`, never mixed), so login cookies reach the frame.
8. **Use cases and scenarios are data, owned by `<plan>/use-cases.js`.** `LIVE_PLAY` has exactly one entry per scenario, same id, same order. A wrong or missing scenario → fix it with the `naphatwx-tools:generate-use-case` skill.
9. **The surface decides who plays it.** `ui` → `steps` played by hand in the frame, no `prompt`. `mcp`, `api`, `job` → a `prompt` the AI plays. `check-live.js` fails on any other mix.
10. **AI results are recorded, never invented.** Every status in `results.js` comes from calls the agent really made on the local app, kept in `calls` as sent and as answered. Mask tokens, cookies and internal hosts in them; never record a credential. A viewer's own Pass / Fail on the page wins.
11. **`live.js` and `results.js` are strict JSON** (double quotes, no trailing commas, no comments inside the values).
12. **Ask before you change the app.** A dev login route or a dev-only frame header is a change to the user's repo: list it and get a yes first. Seeds live in `<plan>/live/seeds/` and change nothing in the app.
13. No absolute local paths in any file (`appDir` is relative to `live/`). Code comments max 3 lines. Wrap every `localStorage` call in `try/catch`.
14. **No filler text.** Add only the parts this skill lists. No intro line, subtitle, legend or note that repeats a heading or explains what the page shows. No extra section or example block the user did not ask for.

## Workflow

### 1. Read the feature

- From the plan folder: `overview.html` (scope, screens, errors) and `use-cases.js`.
- Each scenario's `evidence` names its code: `entry` (the route, RPC, tool or command), `gate` (the check on the role) and the line behind each `expect`. Start the scan (step 2) there instead of searching.
- When `<plan>/mock/shared/scenario-play.js` exists, it has each scenario's screen, params and steps. Start from it; names and values change to the seeded ones.
- List per scenario: the screen and route, the data it needs, whether it **writes** (creates or changes data) or only reads, and the role it runs as with the permissions that matter (the scenario's `given` names them). A scenario with `roleGroup` runs as a role of that group in `ROLE_GROUPS`.
- An **AI scenario** (no screen): list the MCP tool and its arguments (`mcp`), the REST or gRPC call (`api`), or the job command (`job`) it plays, and the ids it needs from a seed.

### 2. Scan the app

Read the repo's guide files first (`CLAUDE.md`, `AGENTS.md`, `CONTRIBUTING.md`). They often name the start command, roles, sign-in, the API that creates data and the MCP endpoint, and they win over this skill. A fact neither the guide nor the code shows → ask the user. Never guess.

Delegate to an `Explore` sub-agent. Ask for concrete answers with `file:line`:

- **Start**: how the repo starts locally, as its docs say (`docker compose up -d`, `make dev`, `npm run dev`). Follow the repo's rules (e.g. "everything runs in Docker"). The web port, the API origin, a health route.
- **API**: the create / read / update calls for every entity the scenarios need, their request shapes, validation (name length and characters, for `unique()`), and which states only a background job reaches (`PENDING → READY`).
- **API auth**: how a script authenticates (API key header, service token, dev login). The env var that holds it.
- **UI login**: a dev login route? Its method and shape (GET link or POST body), and the roles it accepts.
- **Roles**: the permissions each of those roles holds, from the seed or permission map, as exact strings (`VIEWER: things.read`, no `things.create`). `use-cases.js` has `ROLE_GROUPS` → start from its roles and permissions.
- **Routes**: the URL of each screen, and the params that set a filter, tab or open a form.
- **Framing**: `X-Frame-Options` or CSP `frame-ancestors` in dev.
- **MCP**: the local MCP endpoint (e.g. `http://localhost:3000/mcp`), its transport, how a client authenticates (a personal token made on a local page or API), and the tool names. Does a tool describe its own fields (e.g. a schema or describe tool)?
- **Jobs**: how an operator runs each job scenario (a command and where it runs, or an API trigger) and what it prints.
- **Existing seed tools**: when the repo has one that works over the API, reading it shows the right calls; reuse its patterns, but the play seeds stay in `live/seeds/`.

### 3. Agree the app changes

- Usually none. List any that are needed and wait for a yes (Hard Rule 12):
    - No dev login route → offer one (dev-only, off in production), or use login type `manual`.
    - A frame header blocks the page → a dev-only relaxation.
- A scenario needing data the API can't create (e.g. no "create user" call) → `skip` with the reason, unless the user agrees to another way.

### 4. Copy the template

- New `live/` → copy `${CLAUDE_SKILL_DIR}/assets/` → `<plan>/live/`, without `preview/`. In `seeds/lib.mjs`, delete the `API_BASE === 'preview'` line. Empty `results.js` to `var PLAYED_RESULTS = {};` (keep its comment lines).
- `live/` already exists → never copy the whole folder, never empty `results.js`. Keep the feature's files (`live.js`, `results.js`, `ai-results.md`, `.env*`, its own seeds), but copy `server.mjs`, `index.html`, `README.md` and `seeds/lib.mjs` again on every run, so the page and server are the plugin's newest. Then redo two edits: delete the `lib.mjs` preview line, and set the page title and `<h1>` (below). List the files the copy changed (`git status`) in the reply.
- Replace the example seeds in `seeds/` with the feature's own.
- Set the page title and `<h1>` to the feature name.
- `LIVE_CONFIG`:

| Field | What |
|-------|------|
| `slug` | feature slug; keys the saved results |
| `base` | the app's web origin, e.g. `http://localhost:3000` |
| `api` | the API origin seeds call, e.g. `http://localhost:3000/api` |
| `apiAuth` | how seeds authenticate to the API, below; `null` when the API is open |
| `appDir` | the app repo root, relative to `live/`; `pretest.up` runs there |
| `pretest` | `up`: the repo's start command (`""` when the user starts it); `health`: a path that answers when the app is up; `timeoutSec` |
| `login` | how the frame signs in, below |
| `role` | default role for scenarios without their own |
| `seedTimeoutSec` | per seed; default 180 |

`apiAuth.type`, in order of preference. Prefer the one that makes the seed act as the **same role the frame signs in as**: a system key can create records the frame's user can't see or change.

| Type | When | Shape |
|------|------|-------|
| `login` | the app's dev login (`login.type` link or post) gives a session the API accepts | `{ "type": "login", "cookie": "access_token" }` sends that cookie as `Authorization: Bearer`; `"send": "cookie"` sends the whole Cookie header; `"header"` / `"prefix"` change where it goes |
| `command` | a CLI the dev is signed in to prints a token | `{ "type": "command", "run": "gh auth token" }`; run in `appDir` on each pick; `header` (default `Authorization`) and `prefix` (default `Bearer `) |
| `header` | a fixed service key or personal access token | `{ "type": "header", "header": "x-api-key", "env": "APP_API_KEY" }`; the value comes from `live/.env` |

`login.type`:

| Type | When | Shape |
|------|------|-------|
| `none` | the app has no login | `{ "type": "none" }` |
| `link` | a GET dev login route | `{ "type": "link", "path": "/dev/login?as={role}&next={next}" }` |
| `post` | a POST dev login route that sets a cookie | `{ "type": "post", "path": "/api/auth/dev-login", "body": { "role": "{role}" } }`; server.mjs posts it and passes the cookie on |
| `manual` | no dev route | `{ "type": "manual" }`; the user signs in once with Open ↗, and the frames share that session |

### 5. Write `LIVE_PLAY`

One entry per scenario in `<plan>/use-cases.js`, same `id`, same order:

| Field | What |
|-------|------|
| `id` | the scenario's id; becomes `#sc-<id>` in links |
| `seed` | `node seeds/<name>.mjs [args]`; prints `{"url"}`. Several scenarios share one seed with args |
| `url` | only for a scenario with no seed: a fixed path starting with `/` |
| `role` | optional role for this scenario (read-only user, another team). A scenario with `roleGroup` signs in as the group's first role in `ROLE_GROUPS` unless the login can't use it; `check-live.js` errors when the role (or the default) is not in the group |
| `steps` | "How to play": imperative; name the exact values the reviewer picks and should see, with `{key}` for what the seed creates (`Read the {ownerName} list: Second thing, then First thing.`) |
| `prompt` | AI scenarios only: the text a viewer pastes into your AI agent, below. `{key}` tokens are filled from the seed's `values`; with no seed, the viewer types them |
| `skip` | instead of the fields above, for a scenario you can't play live: one sentence saying why and where to play it instead |

- **One scenario = one screen = one result.** An entry opens one screen from one seed or url. Never `parts`, part buttons or a list of seeds; `check-live.js` errors on a `parts` field. A scenario that needs a second seed or screen is two scenarios: report it for the `naphatwx-tools:generate-use-case` skill.
- `title`, `story`, `surface` and `expect` come from `use-cases.js`; the file's last lines merge both lists. Keep those lines as the template has them: they keep every scenario in file order, skipped ones included.
- The reviewer compares the screen with "What you should see", so the steps must lead to those exact values:
    - A scenario that signs in as a role other than the default starts with that role and its relevant permissions: "You are signed in as VIEWER: has things.read, not things.create." A `roleGroup` scenario also says the rest of the group gets the same: "GUEST gets the same: it has no things.update either." Add any upstream rule the scenario depends on ("Your SSO user is in a group that can't edit this owner").
    - Use the values the seed really creates (names, tags, versions, titles). When they differ from the scenario's `e.g.` values, the seed wins in the steps; tell the user so the scenario can be updated with the `naphatwx-tools:generate-use-case` skill.
    - Never write `that <thing>`, `the newest <thing>`, `<placeholder>` or `owner-…` for a value the seed knows. Write a fixed value, or a `{key}` the seed returns in `values`. Before the seed runs, the page shows `[<label>: filled in after the seed]`. Only secrets keep a `<placeholder>`.
    - Before writing "tooltip", "hover" or "point at", read the control's component: a tooltip replaced by inline text is read, not hovered (`Read the amber reason under the card's title`).
- Skip, with a reason, only what can't be caused safely on a dev machine (an upstream outage, a 502 from a proxy; point to the mock or the unit tests). A scenario with no screen is not skipped: it gets a `prompt`. A skipped scenario still shows in the tree, with its reason.
- An AI scenario's `prompt`:
    - `mcp`: names the MCP server (the name the steps tell the viewer to add; any name works) and the tools to call, by their bare names (`list_things`).
    - `api`: names the endpoint on the local app (method and path, or gRPC service and method) and how to authenticate (the `.env` key, never its value). The agent calls it with `curl` or `grpcurl`.
    - `job`: names the command and the repo it runs in.
    - Asks the agent to show the exact request and the full response of every call, and to read the tool's input schema first when it has one.
    - Lists the calls in order with their values, `{key}` for what a seed makes. Says "I confirm the writes below" when a call writes.
    - Names the scenario's `evidence.entry` (`path:line`), so the agent can read the handler when an answer surprises it.
    - Ends by asking for the values `expect` checks ("Tell me the new thing's status and the audit message, and the second call's error").
    - A value MCP can't give (e.g. a number only the screen shows) → the seed returns it in `values`. With no seed, a `{key}` the viewer types, and a `lookup` line in the recorded calls saying where it came from.
- An AI scenario's `steps`: for `mcp`, connect the AI agent to the local MCP server once (its own command, e.g. `claude mcp add …` in Claude Code, the token's source; never a token); for `api`, where the agent gets the API token. Then press ▶ Seed, copy the prompt into the agent and approve its calls, check its answer against What you should see.
- A scenario whose `expect` doesn't match what the app should do → report it; don't change `use-cases.js`.

### 5b. List the secrets (`.env.example`)

- One key per secret or local setting a seed or `apiAuth` needs (API key, a token for an outside system the seeds read, a test bucket name).
- The comment line right above each key says what it is and where the user gets it locally (a file path in the app repo, a CLI command, a settings page). Put `Optional` in that comment when the play works without it.
- No values, not even examples that look real. Keep the template's `.gitignore` next to it.
- Tell the user which keys to fill in; never ask them to paste a secret into the chat.

### 6. Write the seeds

- Plain Node `.mjs`, importing only `./lib.mjs` and Node built-ins. They run on the host against `localhost`.
- Each one:
    - `ensure()` the shared data it depends on (org, environment, base records), by natural key.
    - Creates its scenario's own entity with `unique('<name>')` when the scenario writes.
    - Drives the data to the state the scenario starts from, through the same API calls a user or job would make; `poll()` for states a background job reaches.
    - Ends with `done({ url, values })`, with a key for every `{key}` its steps and prompts use (`done({ url, values: { ownerId: owner.id, ownerName: name } })`). Any failed call throws: the frame shows the output, so make messages say what failed.
- Never handle auth in a seed: `api()` already sends the credential server.mjs resolved. Never print an env value.

### 7. Verify

- `node ${CLAUDE_SKILL_DIR}/scripts/check-live.js <plan>/live`: fix every error and every `WARN` (a "tooltip" warning: confirm the control still has one, then keep it).
- Pre-test: `node <plan>/live/server.mjs --up`. It runs `pretest.up`, waits for `health`, warns about framing headers, and prints the page URL.
- With the app up, `.env` filled in and `server.mjs` running, `check-live.js <plan>/live --run-seeds [--server http://localhost:4000]`: picks every seeded scenario twice through the server, with the same `.env` and auth as playing. Both picks must succeed; a writing scenario must get a **new** URL each time (it prints which ones get the same).
- Open the page in a headless browser when one is available and pick every playable scenario: no console errors, the "Creating data…" cover clears, the frame shows the right screen signed in as the right role. After each seed, every `{key}` in the steps and the prompt shows a value, not `[…: filled in after the seed]`. Look at the screenshots.
- Grep for absolute local paths and secrets, and remove them.

### 7b. Review the layout (always)

- Follow `${CLAUDE_SKILL_DIR}/references/layout-review.md`: one fresh `general-purpose` sub-agent per HTML file this run wrote, all in parallel. Each opens its file in a browser and fixes broken layout. The page is the plugin's template, so problems in it are reported, not patched.

### 8. Play the AI scenarios

Do this after step 7 with the app up and `server.mjs` running, or when the user later asks to "play the AI scenarios" of a plan. Local only (Hard Rule 1).

- Get a client the way a viewer would: a local token for each role the scenarios need (for a `roleGroup` scenario, the role its entry signs in as), made through the app (its token page or API, signed in by the dev login). Keep tokens in scratch files only; never print them or write them to `live/`.
- For each AI scenario, in order:
    - Seed it through the server, as the page does: `POST /__play/<id>` with header `X-Play: 1`. Fill the prompt's `{key}` tokens from the answer's `values`.
    - Do what the prompt says, as the scenario's role:
        - `mcp`: `tools/call` through your own MCP tools when they point at the local app, else JSON-RPC over HTTP to the local endpoint (`initialize`, `notifications/initialized`, `tools/call`).
        - `api`: `curl` or `grpcurl` to the local endpoint.
        - `job`: its command, run in `appDir`.
    - Record every call in order: `{ role, tool, arguments, isError, response }` for MCP, `{ command, isError, response }` for an API call (the `curl` / `grpcurl` line, token masked) or a job, `{ lookup }` for a value found another way. The response as returned, masked (Hard Rule 10).
    - Compare with `expect`. Pass only when every item matches. A value that comes from the mock (an id, a count) and differs only because the local data differs is a pass with a note; a different message, status or field is a fail.
- Write `live/results.js`: `PLAYED_RESULTS[<id>] = { status, by, at, note, calls }`. `note` is one line starting with who and when ("<agent name> over MCP, 2026-10-14: …"). An AI scenario that can't be played gets `status: ""` and the reason in `note`.
- Write `live/ai-results.md`, the report:
    - Title and date; the stack (web, API, MCP endpoint, play server).
    - **How it ran**: auth, MCP transport, how data was seeded, local stand-ins for the mock's ids.
    - **Results**: a table `Scenario | Result | Call made | Actual answer | Notes`, then the totals (PASS, FAIL, SKIP out of N).
    - **FAILs and suspected product bugs**, and mock values that differ locally.
- Run `check-live.js` again: it checks `results.js` and prints the recorded counts.

### 9. Confirm

- Output: `✅ Play page created at: <plan>/live/index.html`
- The layout review: files reviewed, count per verdict, and each problem not fixed.
- Counts copied from `check-live.js`: scenarios (by surface), playable live, by the AI (recorded pass, fail), skipped, seed commands.
- The AI's FAILs from `ai-results.md`, each with the call and the answer. For each, open its scenario's `evidence.expect` line: when the code there gives the answer the AI got, the scenario has drifted (run `naphatwx-tools:generate-use-case` verify), not the app.
- The open `MISMATCHES` from `use-cases.js`, one line each, so a tester knows which spec lines the app doesn't follow on purpose or yet.
- App changes made (login route, headers), each with its path.
- The keys to fill in `live/.env`, each with where to get it (from `.env.example`).
- Skipped scenarios with their reasons.
- How to run it:
    1. Copy `live/.env.example` to `live/.env` and fill in the values. A value already set in the shell wins.
    2. `node <plan>/live/server.mjs --up` (starts the app, waits for it, serves the page). Without `--up` when the app is already running.
    3. Open the URL it prints. Pick a scenario, play it, mark Pass or Fail, then "Copy as Markdown" under Results. To test again, **Clear** (per use case) or **Clear all** (bottom right) drops the Pass / Fail marks and notes.
    4. An AI scenario already shows the agent's result and its calls. To check it yourself: ▶ Seed, Copy prompt, paste it into your AI agent.
