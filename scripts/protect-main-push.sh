#!/usr/bin/env sh
set -eu

while read -r _ _ remote _; do
  if [ "$remote" = "refs/heads/main" ] || [ "$remote" = "refs/heads/master" ]; then
    echo "保護ブランチ ($remote) への push は禁止されています。" >&2
    exit 1
  fi
done
