#!/usr/bin/env bash
set -u

deny() { printf '{"decision":"deny","reason":"%s"}\n' "$1"; exit 0; }
ask() { printf '{"decision":"force_ask","reason":"%s"}\n' "$1"; exit 0; }
allow() { printf '{"decision":"allow"}\n'; exit 0; }

command -v jq >/dev/null 2>&1 || deny "jq コマンドが見つからないため安全側でブロックしました。"
input=$(cat 2>/dev/null) || deny "標準入力の読み取りに失敗したためブロックしました。"
command_line=$(printf '%s' "$input" | jq -er '.toolCall.args.CommandLine | strings' 2>/dev/null) || deny "CommandLine を解析できないためブロックしました。"
[[ -n $command_line ]] || deny "CommandLine が空のためブロックしました。"
cwd=$(printf '%s' "$input" | jq -r '.cwd // .workspacePaths[0] // empty' 2>/dev/null) || deny "cwd を解析できないためブロックしました。"

q="\"'"
lower=${command_line,,}
if [[ $command_line =~ (^|[^[:alnum:]_-])--no-verify([^[:alnum:]_-]|$) ]] \
  || [[ $lower =~ (^|[^a-z0-9_])lefthook=[$q]?(0|false)($|[^a-z0-9_]) ]] \
  || [[ $lower == *"lefthook_exclude="* ]] \
  || [[ $lower == *"core.hooks""path"* ]] \
  || { [[ $command_line =~ (^|[^[:alnum:]_/-])git([[:space:]]+[^;&|]+)?[[:space:]]+(commit|am)([[:space:]]|$) ]] && [[ $command_line =~ [[:space:]]-[[:alnum:]]*n[[:alnum:]]*([[:space:]$q]|$) ]]; }; then
  deny "ローカルフックを回避する Git 操作は禁止されています。"
fi

[[ $command_line =~ (^|[^[:alnum:]_/-])git([[:space:]]+[^;&|]+)?[[:space:]]+push([[:space:]]|$) ]] || allow

if [[ $command_line =~ [[:space:]]--(force|delete|mirror)([[:space:]]|$) ]] \
  || [[ $command_line =~ [[:space:]]-[[:alnum:]]*[fd][[:alnum:]]*([[:space:]]|$) ]] \
  || [[ $command_line =~ [[:space:]][$q]?[+:][^[:space:]$q]+ ]] \
  || [[ $command_line =~ ([[:space:]$q]|:)(refs/heads/)?(main|master)([[:space:]$q]|$) ]]; then
  deny "破壊的な git push または保護ブランチへの push は禁止されています。"
fi

branch=$(git -C "${cwd:-.}" symbolic-ref --short HEAD 2>/dev/null || true)
[[ $branch == "main" || $branch == "master" ]] && deny "保護ブランチ (${branch}) からの git push は禁止されています。"
[[ $command_line =~ [[:space:]]--(force-with-lease(=[^[:space:]]+)?|force-if-includes|all|branches)([[:space:]]|$) ]] && ask "確認が必要な git push オプションが含まれています。"
[[ -z $branch ]] && ask "現在ブランチを特定できないため git push の確認が必要です。"
allow
