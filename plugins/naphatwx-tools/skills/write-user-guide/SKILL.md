---
name: write-user-guide
description: Write a markdown user guide for a feature, in plain words for end users, from its docs and UI code. Use when the user says "write a user guide for X" or "explain this feature to users". Shows it in chat or saves a .md; a styled HTML page is naphatwx-tools:generate-html-docs.
---

# User Guide Generator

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

**Expected format:** `<feature-domain>` or `<feature-domain> <output-path>`

## Workflow

### 0. Ask Output Preference (if no output path provided)

Ask the user with AskUserQuestion:

```
Question: "How would you like to receive the user guide?"
Options:
1. "Display as text" - Show in chat
2. "Save to default location" - docs/features/{feature-domain}/user-guide.md
3. "Save to custom path" - I will specify the path
```

### 1. Read Feature Documentation

Find and read the relevant docs for the feature domain:

- README, architecture, spec, or any markdown files under `docs/`
- Frontend UI files related to the feature

Extract:

- Feature purpose and overview
- What users can do (user stories)
- Key concepts and terms
- UI pages, buttons, forms, and status indicators
- Permissions and roles

### 2. Write the User Guide

Use this structure:

```markdown
# [Feature Name] User Guide

## What is [Feature Name]?

[2-3 simple sentences about what it does and why it's useful]

## Key Concepts

[Table or list explaining important terms]

## How To: [Main Task 1]

📸 **[SCREENSHOT PLACEHOLDER]**
_Show: [what to highlight and where]_

1. [Step]
2. [Step]
3. [Step]

## How To: [Main Task 2]

[Repeat pattern...]

## Common Scenarios

### "[User goal]"

[Steps to achieve it]

## Troubleshooting

### "[Problem]"

- **Cause:** [Why it happens]
- **Solution:** [How to fix it]

## Quick Reference

| Action | Where | Permission |
| ------ | ----- | ---------- |

## Tips

✅ [Tip 1]
✅ [Tip 2]
```

### 3. Writing Rules

- Use simple words and short sentences
- Write in active voice ("Click Save" not "Save should be clicked")
- Address the user as "you"
- Number every step
- Add a screenshot placeholder for every UI interaction
- No technical jargon, no code, no API references

### 4. Save the Guide

- Deliver it as picked in step 0, or to the path given in the arguments. Custom path → ask for it, then save there.
- Always confirm with: "✅ User guide created at: {path}"
