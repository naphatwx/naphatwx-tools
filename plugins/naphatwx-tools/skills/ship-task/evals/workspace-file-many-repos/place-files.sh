#!/usr/bin/env bash
set -eu
cp -R "$(dirname "$0")/files/." .
export GIT_AUTHOR_NAME=dev GIT_AUTHOR_EMAIL=dev@example.com GIT_COMMITTER_NAME=dev GIT_COMMITTER_EMAIL=dev@example.com
root="$PWD"
for repo in code/my-app code/my-worker services/my-api; do
  origin="$root/origins/$(basename "$repo").git"
  git init -q --bare -b main "$origin"
  cd "$root/$repo"
  git init -q -b main .
  git add -A
  git commit -q -m "feat: base"
  git remote add origin "$origin"
  git push -q origin main main:refs/heads/feature/042-thing-export
done
