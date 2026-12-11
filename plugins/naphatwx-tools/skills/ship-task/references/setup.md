# Setup: pick the tasks folder for this device

Task folders (`NNN-slug/`) live in one folder outside every repo, so a task that spans repos has one home. The path is per device, saved in `~/.claude/naphatwx-ship-task/config.json` as `{ "tasksDir": "<absolute path>" }`.

1. **Show the current one.** Config exists → show its `tasksDir` and say it will be replaced.
2. **Ask** with AskUserQuestion: "Which absolute path should hold the task folders on this device?" Offer, as options, the parent of the repo root plus `/tasks`, and `~/tasks`. Never pick one for the user; the user may type another path.
3. **Check the answer.** Expand `~` to the home folder. Not an absolute path → ask again. Inside a git checkout (`git -C <path or its nearest existing parent> rev-parse --show-toplevel` succeeds) → say the task folders would show in that repo's changes, and ask to confirm or pick another.
4. **Save.** `mkdir -p <path>`, then write the config file (create `~/.claude/naphatwx-ship-task/` if missing). Keep any other keys in it.
5. **Report** the path in one line. Older tasks in a repo's `tasks/` stay where they are; resume still finds them. Move them only when the user asks.
