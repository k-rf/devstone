#! /usr/bin/env bash

set -euo pipefail

cp -n .devcontainer/.env.local.example .devcontainer/.env.local || true

ORCA_DIR="${HOME}/.orca-devstone"
ORCA_MACHINE_ID_FILE="${ORCA_DIR}/machine-id"

mkdir -p "${ORCA_DIR}/worktrees"
chmod 700 "${ORCA_DIR}"

if [ -d "${ORCA_MACHINE_ID_FILE}" ]; then
  echo "Error: ${ORCA_MACHINE_ID_FILE} is a directory (likely created by running docker compose up directly)." >&2
  echo "Remove it (rmdir \"${ORCA_MACHINE_ID_FILE}\") and re-run .devcontainer/script/initialize-command.sh." >&2
  exit 1
fi

if [ ! -s "${ORCA_MACHINE_ID_FILE}" ]; then
  tmp_machine_id="$(mktemp "${ORCA_DIR}/.machine-id.tmp.XXXXXX")"
  trap 'rm -f "${tmp_machine_id}"' EXIT
  machine_id=""
  while [ -z "${machine_id}" ] || [ "${machine_id}" = "00000000000000000000000000000000" ]; do
    machine_id="$(od -An -tx1 -N16 /dev/urandom | tr -d ' \t\n\r')"
  done
  printf '%s\n' "${machine_id}" > "${tmp_machine_id}"
  chmod 644 "${tmp_machine_id}"
  mv -f "${tmp_machine_id}" "${ORCA_MACHINE_ID_FILE}"
  trap - EXIT
fi

mkdir -p "${HOME}/.t3"
mkdir -p "${HOME}/.config/ghealth"
mkdir -p "${HOME}/.config/gcloud"
mkdir -p "${HOME}/.pulumi"
mkdir -p "${HOME}/.docker"
