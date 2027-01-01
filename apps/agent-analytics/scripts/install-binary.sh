#!/usr/bin/env sh
set -eu

BIN_NAME="agent-analytics"
SCRIPT_DIR=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)
PKG_ROOT=$(CDPATH='' cd -- "$SCRIPT_DIR/.." && pwd)
SRC_BIN="${PKG_ROOT}/dist/${BIN_NAME}"

if [ ! -f "$SRC_BIN" ]; then
  printf 'Error: ビルド済みバイナリが見つかりません: %s\n' "$SRC_BIN" >&2
  printf '先に `moon run agent-analytics:build-binary` を実行してください。\n' >&2
  exit 1
fi

set_home_prefix() {
  if [ -z "${HOME:-}" ]; then
    printf 'Error: %s\n' "$1" >&2
    exit 1
  fi
  HOME_PREFIX="$HOME"
  while [ -n "$HOME_PREFIX" ]; do
    case "$HOME_PREFIX" in
      */) HOME_PREFIX=${HOME_PREFIX%/} ;;
      *) break ;;
    esac
  done
}

if [ -n "${AGENT_ANALYTICS_INSTALL_DIR:-}" ]; then
  case "$AGENT_ANALYTICS_INSTALL_DIR" in
    *[![:space:]]*) ;;
    *)
      printf 'Error: AGENT_ANALYTICS_INSTALL_DIR に空白のみの値は指定できません。\n' >&2
      exit 1
      ;;
  esac
  INSTALL_DIR="$AGENT_ANALYTICS_INSTALL_DIR"
  case "$INSTALL_DIR" in
    '~' | '~/'*)
      set_home_prefix "HOME が未設定のため ${INSTALL_DIR} を展開できません。"
      if [ "$INSTALL_DIR" = '~' ]; then
        INSTALL_DIR="${HOME_PREFIX:-/}"
      else
        INSTALL_DIR="${HOME_PREFIX}${INSTALL_DIR#?}"
      fi
      ;;
  esac
else
  set_home_prefix 'HOME が未設定のため既定の配置先を決定できません。'
  INSTALL_DIR="${HOME_PREFIX}/.gemini/bin"
fi

while [ "$INSTALL_DIR" != "/" ]; do
  case "$INSTALL_DIR" in
    */) INSTALL_DIR=${INSTALL_DIR%/} ;;
    *) break ;;
  esac
done

INSTALL_PREFIX="${INSTALL_DIR%/}"
DEST_PATH="${INSTALL_PREFIX}/${BIN_NAME}"
TMP_TEMPLATE="${INSTALL_PREFIX}/.${BIN_NAME}.tmp.XXXXXX"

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

printf 'Installed %s to %s\n' "$BIN_NAME" "$DEST_PATH"
