#! /usr/bin/env bash

set -euo pipefail

EXTENSION_REPO="github/gh-stack"
EXTENSION_NAME="gh-stack"
GH_DATA_DIR="${XDG_DATA_HOME:-${HOME}/.local/share}/gh"
EXTENSION_BIN="${GH_DATA_DIR}/extensions/${EXTENSION_NAME}/${EXTENSION_NAME}"

if ! command -v gh >/dev/null 2>&1; then
  echo "Error: gh CLI is not installed." >&2
  exit 1
fi

# REMARKS: gh extension list は未認証環境で終了コード 4 になるため、ローカル配置済みの実行ファイルを直接確認してオフライン・未認証時の冪等性を保つ。
if [[ -f "${EXTENSION_BIN}" && -x "${EXTENSION_BIN}" ]]; then
  echo "${EXTENSION_REPO} is already installed (${EXTENSION_BIN}); skipping."
  exit 0
fi

gh extension install "${EXTENSION_REPO}"
