#!/usr/bin/env sh
set -eu

SCRIPT_DIR=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)
PKG_ROOT=$(CDPATH='' cd -- "$SCRIPT_DIR/.." && pwd)
SRC_BIN="${PKG_ROOT}/dist/agent-analytics"

if [ ! -f "$SRC_BIN" ]; then
  printf 'Error: ビルド済みバイナリが見つかりません: %s\n' "$SRC_BIN" >&2
  printf '先に `moon run agent-analytics:build-binary` を実行してください。\n' >&2
  exit 1
fi

if [ -n "${AGENT_ANALYTICS_INSTALL_DIR:-}" ]; then
  INSTALL_DIR="$AGENT_ANALYTICS_INSTALL_DIR"
  case "$INSTALL_DIR" in
    '~')
      if [ -z "${HOME:-}" ]; then
        printf 'Error: HOME が未設定のため %s を展開できません。\n' "$INSTALL_DIR" >&2
        exit 1
      fi
      INSTALL_DIR="$HOME"
      ;;
    '~/'*)
      if [ -z "${HOME:-}" ]; then
        printf 'Error: HOME が未設定のため %s を展開できません。\n' "$INSTALL_DIR" >&2
        exit 1
      fi
      INSTALL_DIR="${HOME}${INSTALL_DIR#?}"
      ;;
  esac
else
  if [ -z "${HOME:-}" ]; then
    printf 'Error: HOME が未設定のため既定の配置先を決定できません。\n' >&2
    exit 1
  fi
  INSTALL_DIR="${HOME}/.gemini/bin"
fi

while [ "$INSTALL_DIR" != "/" ]; do
  case "$INSTALL_DIR" in
    */) INSTALL_DIR=${INSTALL_DIR%/} ;;
    *) break ;;
  esac
done

if [ "$INSTALL_DIR" = "/" ]; then
  DEST_PATH="/agent-analytics"
  TMP_TEMPLATE="/.agent-analytics.tmp.XXXXXX"
else
  DEST_PATH="${INSTALL_DIR}/agent-analytics"
  TMP_TEMPLATE="${INSTALL_DIR}/.agent-analytics.tmp.XXXXXX"
fi

if [ -d "$DEST_PATH" ]; then
  printf 'Error: 配置先パスが既存ディレクトリのため配置できません: %s\n' "$DEST_PATH" >&2
  exit 1
fi

mkdir -p -- "$INSTALL_DIR"

TMP_FILE=""
cleanup() {
  if [ -n "${TMP_FILE:-}" ]; then
    rm -f -- "$TMP_FILE"
    TMP_FILE=""
  fi
}

on_signal() {
  cleanup
  exit 1
}

trap cleanup EXIT
trap on_signal HUP INT TERM

TMP_FILE=$(mktemp -- "$TMP_TEMPLATE")
cp -- "$SRC_BIN" "$TMP_FILE"
chmod 0755 -- "$TMP_FILE"
mv -f -- "$TMP_FILE" "$DEST_PATH"

TMP_FILE=""
trap - EXIT HUP INT TERM

printf 'Installed agent-analytics to %s\n' "$DEST_PATH"
