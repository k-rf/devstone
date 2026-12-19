#!/usr/bin/env bash
set -u

deny() { printf '{"decision":"deny","reason":"%s"}\n' "$1"; exit 0; }
force_ask() { printf '{"decision":"force_ask","reason":"%s"}\n' "$1"; exit 0; }
ask() { printf '{"decision":"ask"}\n'; exit 0; }

command -v jq >/dev/null 2>&1 || deny "jq コマンドが見つからないため安全側でブロックしました。"
input=$(cat 2>/dev/null) || deny "標準入力の読み取りに失敗したためブロックしました。"
command_line=$(printf '%s' "$input" | jq -er '.toolCall.args.CommandLine | strings' 2>/dev/null) || deny "CommandLine を解析できないためブロックしました。"
[[ -n $command_line ]] || deny "CommandLine が空のためブロックしました。"

q="\"'"
end="([$q]?([[:space:];&|()]|$))"
no_sep='[^;&|]+'
ref_tail="[^[:space:];&|()$q]+"
lease_value="[^[:space:];&|()<>]*"
git_command="(^|[[:space:];&|(])[$q]?([^[:space:];&|()]*/)?git[$q]?"
cd_command="(^|[[:space:];&|(])[$q]?cd${end}"
lower=${command_line,,}

if [[ $command_line =~ (^|[^[:alnum:]_-])--no-verify([^[:alnum:]_-]|$) ]] \
  || [[ $lower =~ (^|[^a-z0-9_])lefthook=[$q]?(0|false)($|[^a-z0-9_]) ]] \
  || [[ $lower == *"lefthook_exclude="* ]] \
  || [[ $lower == *"core.hooks""path"* ]] \
  || { [[ $command_line =~ ${git_command}([[:space:]]+${no_sep})?[[:space:]]+[$q]?(commit|am)${end} ]] && [[ $command_line =~ [[:space:]][$q]?-[[:alnum:]]*n([[:alnum:]]*${end}|m|F|C|c|t|u|S|p) ]]; }; then
  deny "ローカルフックを回避する Git 操作は禁止されています。"
fi

[[ $command_line =~ ${git_command}([[:space:]]+${no_sep})?[[:space:]]+[$q]?push${end} ]] || ask

if [[ $command_line =~ [[:space:]][$q]?--(force|delete|mirror)${end} ]] \
  || [[ $command_line =~ [[:space:]][$q]?-[[:alnum:]]*[fd][[:alnum:]]*${end} ]] \
  || [[ $command_line =~ [[:space:]][$q]*[+:][$q]*${ref_tail} ]] \
  || [[ $command_line =~ ([[:space:]$q]|:)(refs/heads/)?(main|master)${end} ]]; then
  deny "破壊的な git push または保護ブランチへの push は禁止されています。"
fi

cwd=$(printf '%s' "$input" | jq -er '(.cwd | strings | select(length > 0)) // (.workspacePaths[0] | strings | select(length > 0))' 2>/dev/null) || deny "作業ディレクトリを特定できないため安全側でブロックしました。"
[[ -d $cwd ]] || deny "指定された作業ディレクトリが存在しないため安全側でブロックしました。"

if [[ $command_line =~ [[:space:]][$q]?-C ]] \
  || [[ $command_line =~ [[:space:]][$q]?--git-dir([=[:space:]$q]|$) ]] \
  || [[ $command_line =~ (^|[^[:alnum:]_])GIT_DIR= ]] \
  || [[ $command_line =~ $cd_command ]]; then
  force_ask "対象リポジトリまたは作業ディレクトリが変更されているため git push の確認が必要です。"
fi

branch=$(git -C "$cwd" symbolic-ref --short HEAD 2>/dev/null || true)
[[ $branch == "main" || $branch == "master" ]] && deny "保護ブランチ (${branch}) からの git push は禁止されています。"
[[ $command_line =~ [[:space:]][$q]?--(force-with-lease(=${lease_value})?|force-if-includes|all|branches)${end} ]] && force_ask "確認が必要な git push オプションが含まれています。"
[[ -z $branch ]] && force_ask "現在ブランチを特定できないため git push の確認が必要です。"
ask
