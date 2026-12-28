import { describe, expect, it } from "bun:test";
import { spawnSync } from "node:child_process";
import path from "node:path";

import { evaluateCommand } from "./git-guard";

interface TestCase<Input> {
  readonly case: string;
  readonly input: Input;
}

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
  it.each<TestCase<string>>([
    { case: "通常の git status", input: "git status" },
    { case: "feature ブランチへの通常 push", input: "git push -u origin feature/foo" },
    { case: "gh stack push", input: "gh stack push" },
    { case: "gh stack submit --auto", input: "gh stack submit --auto" },
    { case: "gh stack sync", input: "gh stack sync" },
    { case: "gh stack rebase --upstack", input: "gh stack rebase --upstack" },
    { case: "通常の git rebase", input: "git rebase main" },
    { case: "コミットメッセージ内の危険文字列", input: 'git commit -m "fix --no-verify --force"' },
    {
      case: "ヒアドキュメント内の危険コマンド文字列",
      input: "gh pr create --body \"$(cat <<'EOF'\ngit push --force\nEOF\n)\"",
    },
    { case: "読み取り系の git grep --no-verify", input: "git grep --no-verify" },
    {
      case: "&& 連結で後続コマンドに -f を含む通常 push",
      input: "git push origin feat && rm -f tmp",
    },
  ])("$case は ask を返す", ({ input }) => {
    expect(evaluateCommand(input)).toEqual({ decision: "ask" });
  });
});

describe("フック回避と破壊的 push は deny を返す", () => {
  it.each<TestCase<string>>([
    { case: "LEFTHOOK=0", input: 'LEFTHOOK=0 git commit -m "x"' },
    { case: "LEFTHOOK_EXCLUDE 指定", input: 'LEFTHOOK_EXCLUDE=secretlint git commit -m "x"' },
    { case: "git -c core.hooksPath", input: "git -c core.hooksPath=/dev/null commit" },
    { case: "git config core.hooksPath 書き込み", input: "git config core.hooksPath /dev/null" },
    { case: "git commit --no-verify", input: "git commit --no-verify" },
    { case: "git rebase --no-verify", input: "git rebase --no-verify main" },
    { case: "git commit -n", input: "git commit -n" },
    { case: "git push --force", input: "git push --force" },
    { case: "git push -f", input: "git push -f" },
    { case: "git push --delete", input: "git push --delete origin feat" },
    { case: "git push --mirror", input: "git push --mirror" },
    {
      case: "-f と --force-with-lease 併用時は deny 優先",
      input: "git push -f --force-with-lease",
    },
  ])("$case は deny を返す", ({ input }) => {
    const result = evaluateCommand(input);
    expect(result.decision).toBe("deny");
    expect(result.reason).toBeTruthy();
  });
});

describe("rebase 運用で使う git push オプションは force_ask を返す", () => {
  it.each<TestCase<string>>([
    { case: "--force-with-lease", input: "git push --force-with-lease" },
    { case: "--force-if-includes", input: "git push --force-if-includes" },
  ])("$case は force_ask を返す", ({ input }) => {
    const result = evaluateCommand(input);
    expect(result.decision).toBe("force_ask");
    expect(result.reason).toBeTruthy();
  });
});

describe("CLI 直接起動で単一行 JSON を返す", () => {
  it.each<TestCase<string>>([
    { case: "通常コマンド", input: payload("pnpm install") },
    {
      case: "対象外ツール",
      input: JSON.stringify({ toolCall: { name: "read_file", args: {} } }),
    },
  ])("$case は ask の単一行 JSON を返す", ({ input }) => {
    const result = runCli(input);
    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
    expect(result.stdout.trim()).toBe('{"decision":"ask"}');
  });

  it.each<TestCase<string>>([
    { case: "危険コマンド", input: payload("git push --force") },
    { case: "不正 JSON（fail-closed）", input: "{invalid" },
  ])("$case は deny の単一行 JSON を返す", ({ input }) => {
    const result = runCli(input);
    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
    expect(result.stdout.trim()).toMatch(/^\{"decision":"deny","reason":".+"\}$/u);
  });
});
