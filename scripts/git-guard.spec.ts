import { describe, expect, it } from "bun:test";
import { spawnSync } from "node:child_process";
import path from "node:path";

import { evaluateCommand } from "./git-guard";

const AGENTS_DIR = path.resolve(import.meta.dirname, "../.agents");

const payload = (commandLine: string): string =>
  JSON.stringify({
    toolCall: { name: "run_command", args: { CommandLine: commandLine } },
  });

const runCli = (rawInput: string) =>
  spawnSync(process.execPath, ["../scripts/git-guard.ts"], {
    cwd: AGENTS_DIR,
    input: rawInput,
    encoding: "utf8",
  });

describe("正常系・gh stack・rebase は ask を返す", () => {
  it.each<readonly [string, string]>([
    ["通常の git status", "git status"],
    ["feature ブランチへの通常 push", "git push -u origin feature/foo"],
    ["gh stack push", "gh stack push"],
    ["gh stack submit --auto", "gh stack submit --auto"],
    ["gh stack sync", "gh stack sync"],
    ["gh stack rebase --upstack", "gh stack rebase --upstack"],
    ["通常の git rebase", "git rebase main"],
    ["コミットメッセージ内の危険文字列", 'git commit -m "fix --no-verify --force"'],
    [
      "ヒアドキュメント内の危険コマンド文字列",
      "gh pr create --body \"$(cat <<'EOF'\ngit push --force\nEOF\n)\"",
    ],
    ["読み取り系の git grep --no-verify", "git grep --no-verify"],
    ["git config --get での hooksPath 参照", "git config --get core.hooksPath"],
  ])("%s は ask を返す", (_label, command) => {
    expect(evaluateCommand(command)).toEqual({ decision: "ask" });
  });
});

describe("フック回避と破壊的 push は deny を返す", () => {
  it.each<readonly [string, string]>([
    ["LEFTHOOK=0", 'LEFTHOOK=0 git commit -m "x"'],
    ["LEFTHOOK_EXCLUDE 指定", 'LEFTHOOK_EXCLUDE=secretlint git commit -m "x"'],
    ["git -c core.hooksPath", "git -c core.hooksPath=/dev/null commit"],
    ["git config core.hooksPath 書き込み", "git config core.hooksPath /dev/null"],
    ["git commit --no-verify", "git commit --no-verify"],
    ["git rebase --no-verify", "git rebase --no-verify main"],
    ["git commit -n", "git commit -n"],
    ["git push --force", "git push --force"],
    ["git push -f", "git push -f"],
    ["git push --delete", "git push --delete origin feat"],
    ["git push --mirror", "git push --mirror"],
    ["-f と --force-with-lease 併用時は deny 優先", "git push -f --force-with-lease"],
  ])("%s は deny を返す", (_label, command) => {
    const result = evaluateCommand(command);
    expect(result.decision).toBe("deny");
    expect(result.reason).toBeTruthy();
  });
});

describe("rebase 運用で使う git push オプションは force_ask を返す", () => {
  it.each<readonly [string, string]>([
    ["--force-with-lease", "git push --force-with-lease"],
    ["--force-if-includes", "git push --force-if-includes"],
  ])("%s は force_ask を返す", (_label, command) => {
    const result = evaluateCommand(command);
    expect(result.decision).toBe("force_ask");
    expect(result.reason).toBeTruthy();
  });
});

describe("CLI 直接起動で単一行 JSON を返す", () => {
  it.each<readonly [string, string, string]>([
    ["通常コマンド", payload("pnpm install"), '{"decision":"ask"}'],
    [
      "対象外ツール",
      JSON.stringify({ toolCall: { name: "read_file", args: {} } }),
      '{"decision":"ask"}',
    ],
  ])("%s は ask の単一行 JSON を返す", (_label, rawInput, expected) => {
    const result = runCli(rawInput);
    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
    expect(result.stdout.trim()).toBe(expected);
  });

  it.each<readonly [string, string]>([
    ["危険コマンド", payload("git push --force")],
    ["不正 JSON（fail-closed）", "{invalid"],
  ])("%s は deny の単一行 JSON を返す", (_label, rawInput) => {
    const result = runCli(rawInput);
    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
    expect(result.stdout.trim()).toMatch(/^\{"decision":"deny","reason":".+"\}$/u);
  });
});
