---
tags: [skill-creator]
max_turns: 60
timeout_seconds: 1200
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash, Agent]
---

list the use cases for this feature: users export an owner's things as a CSV file, from the things page or with the `my-app things export <ownerId>` command. An owner with no things exports a file with only the header row. An export of more than 10,000 rows is refused. This is not for a task.

Input files: README.md
