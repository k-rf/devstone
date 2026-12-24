#!/usr/bin/env bash
set -u

deny() { printf '{"decision":"deny","reason":"%s"}\n' "$1"; exit 0; }
ask() { printf '{"decision":"ask"}\n'; exit 0; }

command -v jq >/dev/null 2>&1 || deny "jq コマンドが見つからないため安全側でブロックしました。"
input=$(cat 2>/dev/null) || deny "標準入力の読み取りに失敗したためブロックしました。"
tool_name=$(printf '%s' "$input" | jq -r 'if (.toolCall | type) == "object" and (.toolCall.name | type) == "string" then .toolCall.name else empty end' 2>/dev/null) || deny "入力 JSON を解析できないため安全側でブロックしました。"
[[ -n $tool_name && $tool_name != "run_command" ]] && ask
command_line=$(printf '%s' "$input" | jq -er '.toolCall.args.CommandLine | strings | select(test("\\S"))' 2>/dev/null) || deny "CommandLine を解析できないため安全側でブロックしました。"

lower=${command_line,,}
shell_pattern='(^|[^[:alnum:]_-])(ba|z|da)?sh([^[:alnum:]_-]|$)'
[[ $lower != *"git"* && $lower != *"lefthook"* && ! $lower =~ $shell_pattern ]] && ask

command -v bun >/dev/null 2>&1 || deny "bun コマンドが見つからないため安全側でブロックしました。"
script_dir=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd -P 2>/dev/null) || deny "フックの配置ディレクトリを特定できないため安全側でブロックしました。"
output=$(printf '%s' "$input" | bun "${script_dir}/git-guard.ts" 2>/dev/null) || deny "git-guard の実行に失敗したため安全側でブロックしました。"
printf '%s' "$output" | jq -se 'length == 1 and (.[0] | type == "object") and (.[0].decision == "ask" or .[0].decision == "deny" or .[0].decision == "force_ask")' >/dev/null 2>&1 || deny "git-guard の出力が不正なため安全側でブロックしました。"
printf '%s' "$output" | jq -c .
