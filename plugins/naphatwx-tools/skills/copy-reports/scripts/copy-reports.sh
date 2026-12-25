#!/usr/bin/env bash
# Copies report output (e2e-test, smoke-test, deployment-plan) from a git worktree into <task folder>/reports/<repo>/.
# Never deletes anything in the worktree.
# e2e-results/ and scripts/smoke/results/ hold one folder per spec: on a clash the newer copy wins.
# Usage: copy-reports.sh <task folder> [--dry-run] [extra report folder ...]   (extra folders are repo-relative)
set -euo pipefail

dry=0
task=""
extra=()
for arg in "$@"; do
  case "$arg" in
    --dry-run) dry=1 ;;
    *) if [ -z "$task" ]; then task=$arg; else extra+=("${arg%/}"); fi ;;
  esac
done
if [ -z "$task" ] || { [ ! -f "$task/plan.md" ] && [ ! -f "$task/status.md" ]; }; then
  echo "Not a task folder (no plan.md or status.md): ${task:-none given}" >&2
  exit 1
fi
task=$(cd "$task" && pwd -P)

top=$(git rev-parse --show-toplevel)
common=$(git rev-parse --path-format=absolute --git-common-dir)
main=$(dirname "$common")
if [ "$top" = "$main" ]; then
  echo "Not a worktree: $top is the main checkout. Run this from inside a worktree." >&2
  exit 2
fi
# One folder per repo: a task can span repos that use the same report paths.
reports="$task/reports/$(basename "$main")"
branch=$(git rev-parse --abbrev-ref HEAD | tr '/' '-')
cd "$top"

folders=()
[ -d deploy-plans ] && folders+=(deploy-plans)
[ -d scripts/smoke/results ] && folders+=(scripts/smoke/results)
while IFS= read -r dir; do folders+=("${dir#./}"); done < <(
  find . -type d \( -name node_modules -o -name .git \) -prune -o -type d -name e2e-results -print 2>/dev/null
)
for dir in ${extra[@]+"${extra[@]}"}; do
  [ -d "$dir" ] && folders+=("$dir") || echo "skip  $dir (no such folder)"
done

# A free name in the task folder: <name>-wt-<branch>[-N][.ext]; a run folder keeps no extension split.
# Returns an existing one with the same content, so a rerun does not copy again.
free_name() {
  local parent=$1 name=$2 base ext candidate n=2
  if [ -d "$top/$3" ] || [[ "$name" != *.* ]]; then base=$name; ext=""; else base=${name%.*}; ext=".${name##*.}"; fi
  candidate="$base-wt-$branch$ext"
  while [ -e "$parent/$candidate" ] && ! diff -rq "$3" "$parent/$candidate" >/dev/null 2>&1; do
    candidate="$base-wt-$branch-$n$ext"; n=$((n + 1))
  done
  echo "$candidate"
}

# Newest file time (epoch seconds) inside a file or folder. GNU stat first: its -f prints other text instead of failing clean.
newest() {
  find "$1" -type f -exec stat -c %Y {} + 2>/dev/null | sort -n | tail -1 ||
    find "$1" -type f -exec stat -f %m {} + | sort -n | tail -1
}

# e2e-results/ and scripts/smoke/results/ hold one folder per spec (or _adhoc): the newer copy wins.
one_per_spec() { [ "$1" = scripts/smoke/results ] || [ "$(basename "$1")" = e2e-results ]; }

copied=0 same=0 renamed=0 replaced=0 kept=0 skipped=0
for folder in ${folders[@]+"${folders[@]}"}; do
  if [ -L "$folder" ]; then echo "skip  $folder (symlink, already points elsewhere)"; skipped=$((skipped + 1)); continue; fi
  for entry in "$folder"/* "$folder"/.[!.]*; do
    [ -e "$entry" ] || continue
    # The task folder can sit in this worktree (specs/): never copy it, or what it holds, into itself.
    case "$top/$entry/" in "$task"/*) continue ;; esac
    case "$task/" in "$top/$entry"/*) echo "skip  $entry (holds the task folder)"; skipped=$((skipped + 1)); continue ;; esac
    if [ -n "$(git ls-files -- "$entry")" ]; then echo "skip  $entry (tracked by git)"; skipped=$((skipped + 1)); continue; fi
    dest_dir="$reports/$folder"
    dest="$dest_dir/$(basename "$entry")"
    if [ -e "$dest" ]; then
      if diff -rq "$entry" "$dest" >/dev/null 2>&1; then
        echo "same  $entry (already in the task folder)"
        same=$((same + 1)); continue
      fi
      if one_per_spec "$folder"; then
        wt_time=$(newest "$entry"); task_time=$(newest "$dest")
        if [ "${task_time:-0}" -ge "${wt_time:-0}" ]; then
          echo "keep  $entry (the task folder's copy is newer; worktree copy left in place)"
          kept=$((kept + 1)); continue
        fi
        echo "replace $entry in the task folder (worktree copy is newer)"
        replaced=$((replaced + 1))
        [ $dry = 1 ] && continue
        staging="$dest.keep-reports-$$"
        cp -Rp "$entry" "$staging"
        if ! diff -rq "$entry" "$staging" >/dev/null; then
          rm -rf "$staging"; echo "FAILED copy check for $entry; nothing replaced, worktree copy unchanged." >&2; exit 1
        fi
        rm -rf "$dest"; mv "$staging" "$dest"
        continue
      fi
      dest="$dest_dir/$(free_name "$dest_dir" "$(basename "$entry")" "$entry")"
      if [ -e "$dest" ]; then
        echo "same  $entry (already in the task folder as ${dest#"$task"/})"
        same=$((same + 1)); continue
      fi
      renamed=$((renamed + 1))
      echo "copy  $entry -> ${dest#"$task"/} (name taken)"
    else
      echo "copy  $entry -> ${dest#"$task"/}"
    fi
    [ $dry = 1 ] && { copied=$((copied + 1)); continue; }
    mkdir -p "$dest_dir"
    cp -Rp "$entry" "$dest"
    if ! diff -rq "$entry" "$dest" >/dev/null; then
      echo "FAILED copy check for $entry; worktree copy unchanged." >&2
      exit 1
    fi
    copied=$((copied + 1))
  done
done

[ $dry = 1 ] && mode="dry run, nothing changed" || mode="done"
# Task folders are not copied, so name the ones that go away with the worktree.
for dir in tasks/*/ specs/*/; do
  [ -d "$dir" ] && [ -z "$(git ls-files -- "$dir")" ] && echo "left  ${dir%/} (not in git, not copied: lost when the worktree is deleted)"
done
case "$task/" in "$top"/*) echo "WARNING: the task folder is inside this worktree. Commit it or move it before you delete the worktree." ;; esac

echo "task folder: $task"
echo "$mode: copied $copied ($renamed renamed), replaced $replaced, kept newer in the task folder $kept, already there $same, skipped $skipped"
