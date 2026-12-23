# NNN · {Title} ({ticket id, if any})
- Phase: 1 · Apps: {apps} · Target: {MR/PR target, or "not known yet"} · Next: {one line}
- Branch: {branch, or "not cut yet"} · Updated: {YYYY-MM-DD}
- Links: {[label](url) of each issue, MR and docs URL, joined by " · "; drop this line when none}

## Goal
- Bug: {what goes wrong, for whom, and how to make it happen}
- Cause: {file:line and why it fails}

## Status
- Phase: {phase and its state}
- Done: {phases or tasks finished}
- Written, not run: {code or tests not built or run yet | nothing yet}
- Next: {the next step}

## Accept
- **A1 {Topic} (changed):** {correct behaviour}. Before: {the bug}.

## Tasks
- [ ] T001 [{app}] {fix, with paths} (A1)
- [ ] T002 [{app}] [TEST] {test that fails before the fix} (A1) · after: T001
