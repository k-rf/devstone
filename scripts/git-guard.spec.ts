import { describe, expect, it } from "bun:test";
import { spawnSync } from "node:child_process";
import path from "node:path";

import { evaluateCommand } from "./git-guard";

interface TestCase {
  readonly label: string;
  readonly command: string;
}

interface CliTestCase {
  readonly label: string;
  readonly input: string;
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
  it.each<TestCase>([
    { label: "通常の git status", command: "git status" },
    { label: "feature ブランチへの通常 push", command: "git push -u origin feature/foo" },
    { label: "gh stack push", command: "gh stack push" },
    { label: "gh stack submit --auto", command: "gh stack submit --auto" },
    { label: "gh stack sync", command: "gh stack sync" },
    { label: "gh stack rebase --upstack", command: "gh stack rebase --upstack" },
    { label: "通常の git rebase", command: "git rebase main" },
    {
      label: "コミットメッセージ内の危険文字列",
      command: 'git commit -m "fix --no-verify --force"',
    },
    {
      label: "ヒアドキュメント内の危険コマンド文字列",
      command: "gh pr create --body \"$(cat <<'EOF'\ngit push --force\nEOF\n)\"",
    },
    { label: "読み取り系の git grep --no-verify", command: "git grep --no-verify" },
    { label: "git config --get での hooksPath 参照", command: "git config --get core.hooksPath" },
  ])("$label は ask を返す", ({ command }) => {
    expect(evaluateCommand(command)).toEqual({ decision: "ask" });
  });
});

describe("フック回避と破壊的 push は deny を返す", () => {
  it.each<TestCase>([
    { label: "LEFTHOOK=0", command: 'LEFTHOOK=0 git commit -m "x"' },
    { label: "LEFTHOOK_EXCLUDE 指定", command: 'LEFTHOOK_EXCLUDE=secretlint git commit -m "x"' },
    { label: "git -c core.hooksPath", command: "git -c core.hooksPath=/dev/null commit" },
    { label: "git config core.hooksPath 書き込み", command: "git config core.hooksPath /dev/null" },
    { label: "git commit --no-verify", command: "git commit --no-verify" },
    { label: "git rebase --no-verify", command: "git rebase --no-verify main" },
    { label: "git commit -n", command: "git commit -n" },
    { label: "git push --force", command: "git push --force" },
    { label: "git push -f", command: "git push -f" },
    { label: "git push --delete", command: "git push --delete origin feat" },
    { label: "git push --mirror", command: "git push --mirror" },
    {
      label: "-f と --force-with-lease 併用時は deny 優先",
      command: "git push -f --force-with-lease",
    },
  ])("$label は deny を返す", ({ command }) => {
    const result = evaluateCommand(command);
    expect(result.decision).toBe("deny");
    expect(result.reason).toBeTruthy();
  });
});

describe("rebase 運用で使う git push オプションは force_ask を返す", () => {
  it.each<TestCase>([
    { label: "--force-with-lease", command: "git push --force-with-lease" },
    { label: "--force-if-includes", command: "git push --force-if-includes" },
  ])("$label は force_ask を返す", ({ command }) => {
    const result = evaluateCommand(command);
    expect(result.decision).toBe("force_ask");
    expect(result.reason).toBeTruthy();
  });
});

describe("CLI 直接起動で単一行 JSON を返す", () => {
  it.each<CliTestCase>([
    { label: "通常コマンド", input: payload("pnpm install") },
    {
      label: "対象外ツール",
      input: JSON.stringify({ toolCall: { name: "read_file", args: {} } }),
    },
  ])("$label は ask の単一行 JSON を返す", ({ input }) => {
    const result = runCli(input);
    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
    expect(result.stdout.trim()).toBe('{"decision":"ask"}');
  });

  it.each<CliTestCase>([
    { label: "危険コマンド", input: payload("git push --force") },
    { label: "不正 JSON（fail-closed）", input: "{invalid" },
  ])("$label は deny の単一行 JSON を返す", ({ input }) => {
    const result = runCli(input);
    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
    expect(result.stdout.trim()).toMatch(/^\{"decision":"deny","reason":".+"\}$/u);
  });
});
