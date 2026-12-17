#! /usr/bin/env bash

set -euo pipefail

EXTENSION_REPO="github/gh-stack"

if ! command -v gh >/dev/null 2>&1; then
  echo "Error: gh CLI is not installed." >&2
  exit 1
fi

# REMARKS: --pin / --force なしの gh extension install 自体が、ネットワーク通信前にローカルの extensions/ と manifest.yml の owner を検証するため、未認証・オフライン時の冪等スキップと破損・別オーナー配置の検知を兼ねる。
gh extension install "${EXTENSION_REPO}"
