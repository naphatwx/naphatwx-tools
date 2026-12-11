# Setup: pick the tasks folders for this device

Task folders (`NNN-slug/`) live outside every repo. The env var `NAPHATWX_SHIP_TASK_DIRS` in `~/.claude/settings.json` maps folders to tasks folders, as a JSON object in a string:

```json
{ "default": "~/work/tasks", "~/personal": "~/personal/tasks" }
```

A repo whose root is inside a key folder uses that key's tasks folder; the longest key wins. Any other repo uses `default`.

1. **Show the current map**: `node "${CLAUDE_SKILL_DIR}/scripts/tasks-dir.mjs" --list`.
2. **Ask** with AskUserQuestion what to change: add a folder → tasks folder pair, set `default`, or remove a pair. Then ask for each path. Never pick a path for the user. `default` is optional.
3. **Check** each tasks folder. Inside a git checkout (`git -C <path or its nearest existing parent> rev-parse --show-toplevel` succeeds) → say its task folders would show in that repo's changes, and ask to confirm or pick another.
4. **Save** the whole new map: `node "${CLAUDE_SKILL_DIR}/scripts/tasks-dir.mjs" --save '<json>'`. It rejects a path that is not absolute (after `~`), creates the tasks folders and keeps the other `env` keys. An error → show it and ask again.
5. **Report** the map, one line per pair. Older tasks in a repo's `tasks/` stay where they are; resume still finds them.
