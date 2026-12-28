# deployment-plan

Builds a production deployment plan as one clickable HTML checklist, split into Pre-deploy, Deploy, Post-deploy and Rollback steps, from an MR, a branch, a spec or a described release. With `--evidence` it finds proof that each step of an existing plan was done, puts the images in the plan and ticks the proven steps.

A deploy plan always means: merge the change into the default branch (`master` or `main`), cut a version, then deploy that version to production. It never asks which branch or env.

## When to use it

- You are about to release a change and want every step around the deploy, taken from the change itself.
- You want migrations, new env vars, flags, queues, API order and rollback spelled out before you start.
- You want a checklist you tick while you deploy, then copy as Markdown or save as PDF.
- After the release, you want to share a PDF that shows each step was done (`--evidence`).
- Say: "deployment plan for this MR", "what do I need to do before and after deploy", "deploy plan for branch feature/x", "add evidence to the deployment plan", "find evidence of each step", "attach images to the release plan".

| You want | Use instead |
|----------|-------------|
| Check after the deploy that services still reach each other | `smoke-test` |
| A short changelog of the MR | `generate-changelog` |
| A review of the diff itself | `review-code` |
| Why a Jenkins build failed | `check-job` |

## How it works

Without `--evidence`: plan only. It never runs a migration, sets an env var, deploys, or calls a write tool.

```mermaid
graph TD
    IN[input: MR, branch, spec or description] --> G[read the repo's guide files and runbooks]
    G --> C{what was given?}
    C -->|MR URL or !iid| M[get-mr-diffs]
    C -->|branch| B["git diff against the default branch"]
    C -->|spec| S[read the spec, then the code it points to]
    C -->|description| D[use the text; every step marked check]
    C -->|nothing| B
    M --> SC
    B --> SC
    S --> SC
    D --> SC
    SC[scan, then read the code behind each hit: migrate config, env loader, switches, infra, queues, API callers] --> V["find the default branch and the next version (tags, release script, CI job, changelog)"]
    V --> ST["build steps: Pre starts with merge + cut version; Deploy the version to production; Post; Rollback"]
    ST --> AL[add common steps only when they apply; smoke step only when the repo's smoke tests cover the change]
    AL --> RT[resolve check items with read-only tools, e.g. GitLab or a config-platform tool]
    RT --> RR[re-read every step: source, timing, exact names, rollback, length]
    RR --> Q[ask only about check steps no read-only tool could answer]
    Q --> W{user answers}
    W --> H["copy the template, fill in the plan JSON (scripts/plan-file.mjs)"]
    H --> LR[a fresh sub-agent opens the page and fixes broken layout]
    LR --> R[reply: default branch, version, order, steps per phase, high-risk, still-check steps, layout review, file path]
```

With `--evidence`: read-only. It writes the plan file and one line in the task's log, and never runs an open step by itself.

```mermaid
graph TD
    EV["--evidence [plan path, task folder or task number]"] --> FP{plan found?}
    FP -->|no value, no current task| AP[ask which plan]
    FP -->|yes| RP[read the plan data, the project's guide, the task's log and notes]
    AP --> RP
    RP --> PF[per step: check the live state with read-only tools]
    PF --> PG{is there a page to capture?}
    PG -->|yes| SS[screenshot; the user signs in when the site needs it]
    PG -->|no| TX[render the real text as an image]
    SS --> LK[look at every image: right thing, readable, no secret]
    TX --> LK
    LK --> RS{result}
    RS -->|proven| DN[images, captions, tick]
    RS -->|not proven or not done| OP[no tick, reason in one line]
    RS -->|not due, or rollback not used| ND[no tick, say so]
    RS -->|a person must decide| AU[ask the user] --> RS
    DN --> SV[write the plan with the newest template, check the page and every PDF page]
    OP --> SV
    ND --> SV
    SV --> LG[one line in the task's log]
    LG --> RE[reply: done out of total, newly ticked, open with reason, weak proof, private data, file path, how to export]
```

The plan JSON the page reads:

```mermaid
erDiagram
    PLAN ||--|{ PHASE : has
    PHASE ||--o{ STEP : has
    STEP ||--o{ EVIDENCE : has
    IMAGES ||--o{ EVIDENCE : "used by"
    PLAN {
        string id "stable per plan; ticks are saved under it"
        string title
        string env "production"
        string source "MR URL or path"
        string createdAt
        list services
        string order "order of deploy"
        list notes
    }
    PHASE {
        string key "pre, deploy, post or rollback"
        string title
    }
    STEP {
        string text "required; starts with a verb"
        string detail
        string cmd "copy button on the page"
        string tag "db env infra flag api data comms check"
        string risk "high only"
        string source "file, MR or spec line"
        bool check "could not confirm in code"
        bool done "proven; ticked when the page opens"
        string open "shown as Not done: ..."
    }
    EVIDENCE {
        string image "key in IMAGES"
        string caption
    }
    IMAGES {
        string key
        string uri "base64, stored once"
    }
```

Rules the diagrams don't show:

- After `--evidence`, a proven step opens ticked and an open step opens unticked, also when the browser has older ticks. A tick you change by hand after that wins. **Reset** clears every tick, proven ones too.
- An open step runs only when you tell it to, one step at a time. A step that deletes something first gets a check of who uses it, a saved copy, an exact list of names, and images before and after.
- Captions say when proof is indirect or from a later time. The reply says when images show personal data or internal addresses.
- Every step, command, table name and log line comes from the code, a migration, a script or a read-only tool result.
- Nothing the release adds (a switch, a page, an RPC, a table) is checked before the deploy.
- Each step is one line; `detail` only when needed, at most 2 short sentences.
- Pre-deploy always starts with "Merge into <default branch> and check its pipeline is green", then "Cut version <next>". With no release mechanism in the repo, the cut-version step is marked check.
- The Deploy phase deploys the version to production, one service per step, in dependency order.
- If the default branch gets more than your change (e.g. other merges in `develop`), one note names the count and the risky ones. No steps, no question.
- `pre`, `deploy` and `post` phases are required. `rollback` is added when there is a way back; a step that cannot be undone is said plainly.
- Rollback turns the feature switch off first. When the app migrates at boot, the down migrations run with the new image before the previous version tag is redeployed, and each one says what data it deletes.
- Secrets never appear. A step names the env var, never its value.
- One action per step. No generic "check everything" filler.
- The repo's guide files win on deploy steps, tools and names.

## Input → output

Input: `<MR url | !iid | branch | spec path | description>` or `--evidence [plan path | task folder | task number]`

- No input: the current branch against the default branch.
- `--evidence` with no value: the plan of the current task, else it asks.

Output: one HTML file, the checklist: tick steps, Hide done, Copy as Markdown, Export PDF, Reset.

- In the task folder when you give a `ship-task` / `ship-task-with-speckit` task folder or number, or run it from inside a task folder. Otherwise it asks which task; "No task" uses the default below:

  ```
  <task folder>/
  └── deploy-plan.html
  ```

- Else at the repo root, unless the repo already has a place for deploy docs:

  ```
  <repo>/
  └── deploy-plans/
      └── <YYYY-MM-DD>-<slug>.html
  ```

- Ticks are saved in the browser under the plan's `id`, so a reopened page keeps them.
- `--evidence` updates the same file. The images are inside it, so it works offline. Export PDF is at the bottom right.
- Plus a chat reply: default branch, version to cut, deploy order, steps per phase, high-risk steps, steps still marked check, the layout review result, the file path.

