# generate-changelog

Turns a GitLab merge request diff into a short changelog, grouped by spec or area, in one copy-paste code block.

## When to use it

- You need a changelog for an MR to paste into a release note or chat.
- The MR description is stale and you want what the diff really changed.
- Say: "changelog for this MR", "what changed in !123".

| You want | Use instead |
|----------|-------------|
| The MR's title and description rewritten and saved | `naphatwx-tools:update-merge-request` |
| A code review of the MR | `naphatwx-tools:review-code` |
| Your own commits as weekly achievements | `naphatwx-tools:summarize-weekly-work` |

## How it works

```mermaid
graph TD
    A[arguments] -->|empty| U[print usage, stop]
    A --> B[strip --tiny / --full, keep the MR reference]
    B --> C[get-mr-diffs]
    C -->|MCP not authorized, repo not local| P[ask the user to paste the diff or file list]
    C --> D[group by spec or area from the diff: app folders, spec folders]
    P --> D
    D --> E[one plain line per area, spec id in parentheses]
    E --> F{flag}
    F -->|--tiny| T[title + one flat bullet per area]
    F -->|none| N[title + one bullet per area with a short detail]
    F -->|--full| L[title + a header per area with sub-bullets]
```

Rules the diagram doesn't show:

- The diff is the only source. The MR title and description are never used.
- No local paths, sandbox names or internal branch names in the output.
- One MR, one changelog. It never edits the MR.

## Input → output

Input: `<mr-url | project!iid | iid> [--tiny|--full]`

Output: one short chat note (which MR, its state), then one code block in chat, tagged `text`:

```
<short summary of the changes> (MR !<iid>)
- <area> (spec 101): <what changed>
- <area>: <what changed>
```
