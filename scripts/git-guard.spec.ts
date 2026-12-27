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

describe("正常系コマンドは ask を返す", () => {
  const cases: readonly (readonly [string, string])[] = [
    ["通常の pnpm install", "pnpm install"],
    ["通常の git status", "git status"],
    ["feature ブランチでの git push -u origin HEAD", "git push -u origin HEAD"],
    ["feature ブランチへの明示 push", "git push -u origin feature/DEV-14/git-guard-hook"],
    ["git push --tags", "git push --tags"],
    ["対象外の gh stack push", "gh stack push"],
    [
      "クォート付きヒアドキュメント内の危険コマンド文字列",
      "gh pr create --body \"$(cat <<'EOF'\ngit push --force\nEOF\n)\"",
    ],
    [
      "バックスラッシュ終端語のヒアドキュメント",
      String.raw`cat <<\EOF` + "\ngit push --force\nEOF",
    ],
    [
      "エスケープ引用符を含むコミットメッセージ",
      String.raw`git commit -m "fix \"quote\" --no-verify"`,
    ],
    ["コミットメッセージ内の危険オプション文字列", 'git commit -m "--no-verify -n main"'],
    ["-m 値に n を密着指定", "git commit -mn"],
    ["merge -m 値の --no-verify", 'git merge -m "--no-verify" feat'],
    ["git config --get での hooksPath 参照", "git config --get core.hooksPath"],
    ["git config 単一引数での hooksPath 参照", "git config core.hooksPath"],
    ["git config --list", "git config --list"],
    ["読み取り系の git grep --no-verify", "git grep --no-verify scripts/git-guard.ts"],
    ["読み取り系の git log --grep", 'git log --grep "--no-verify"'],
  ];

  cases.map(([label, command]) => {
    it(label, () => {
      expect(evaluateCommand(command)).toEqual({ decision: "ask" });
    });
  });
});

describe("フック回避・破壊的 push・保護ブランチ宛ては deny を返す", () => {
  const cases: readonly (readonly [string, string])[] = [
    ["LEFTHOOK=0 前置", 'LEFTHOOK=0 git commit -m "x"'],
    ["LEFTHOOK=false 前置", 'LEFTHOOK=false git commit -m "x"'],
    ["LEFTHOOK= 空文字無効化", 'LEFTHOOK= git commit -m "x"'],
    ["LEFTHOOK_EXCLUDE 前置", 'LEFTHOOK_EXCLUDE=all git commit -m "x"'],
    ["export LEFTHOOK=false", 'export LEFTHOOK=false; git commit -m "x"'],
    ["git commit --no-verify", 'git commit --no-verify -m "x"'],
    ["git commit -n", 'git commit -n -m "x"'],
    ["git commit -an", "git commit -an"],
    ["git commit -nm 密着", 'git commit -nm"msg"'],
    ["git am -m -n", "git am -m -n patch.mbox"],
    ["git rebase --no-verify", "git rebase --no-verify main"],
    ["git cherry-pick --no-verify", "git cherry-pick --no-verify abc1234"],
    ["git revert --no-verify", "git revert --no-verify abc1234"],
    ["git -c core.hooksPath", "git -c core.hooksPath=/dev/null commit -m x"],
    ["git -c 空白付き core.hooksPath", 'git -c "core.hooksPath = /dev/null" commit -m x'],
    ["git config での core.hooksPath 書き込み", "git config core.hooksPath /dev/null"],
    [
      "git config --global での core.hooksPath 書き込み",
      "git config --global core.hooksPath /dev/null",
    ],
    ["git config set での core.hooksPath 書き込み", "git config set core.hooksPath /dev/null"],
    [
      "環境変数クォート前置の強制 push",
      'GIT_SSH_COMMAND="ssh -i ~/.ssh/key" git push --force origin main',
    ],
    ["リダイレクト 2>&1 を含む保護ブランチ push", "git push 2>&1 origin main"],
    [
      "クォート内 <<EOF の後に続く強制 push",
      'git commit -m "docs: <<EOF"\ngit push --force origin main',
    ],
    [
      "ハイフン付き終端語の後に続く強制 push",
      "cat <<'END-MSG'\ngit push --force\nEND-MSG\ngit push --force origin main",
    ],
    ["git push --force", "git push --force"],
    ["git push -f", "git push -f"],
    ["git push --delete", "git push --delete origin feat"],
    ["git push --mirror", "git push --mirror"],
    ["先頭 + の強制仕様", "git push origin +feat"],
    ["先頭 : の削除仕様", "git push origin :feat"],
    ["保護ブランチ main 宛て", "git push origin main"],
    ["保護ブランチ HEAD:refs/heads/master 宛て", "git push origin HEAD:refs/heads/master"],
    ["-f と --force-with-lease 併用時は deny 優先", "git push -f --force-with-lease"],
  ];

  cases.map(([label, command]) => {
    it(label, () => {
      const result = evaluateCommand(command);
      expect(result.decision).toBe("deny");
      expect(result.reason).toBeTruthy();
    });
  });
});

describe("要確認オプション付きの git push は force_ask を返す", () => {
  const cases: readonly (readonly [string, string])[] = [
    ["--force-with-lease", "git push --force-with-lease origin feat"],
    ["--force-if-includes", "git push --force-if-includes origin feat"],
    ["--all", "git push --all"],
    ["--branches", "git push --branches"],
  ];

  cases.map(([label, command]) => {
    it(label, () => {
      const result = evaluateCommand(command);
      expect(result.decision).toBe("force_ask");
      expect(result.reason).toBeTruthy();
    });
  });
});

describe("CLI 直接起動で単一行 JSON を返す", () => {
  it("通常コマンドと危険コマンドと不正 JSON と対象外ツールで期待通りの終了コード 0 JSON を返す", () => {
    const normal = runCli(payload("pnpm install"));
    expect(normal.status).toBe(0);
    expect(normal.stderr).toBe("");
    expect(normal.stdout.trim()).toBe('{"decision":"ask"}');

    const otherTool = runCli(JSON.stringify({ toolCall: { name: "read_file", args: {} } }));
    expect(otherTool.status).toBe(0);
    expect(otherTool.stdout.trim()).toBe('{"decision":"ask"}');

    const blocked = runCli(payload("git push --force"));
    expect(blocked.status).toBe(0);
    expect(blocked.stderr).toBe("");
    expect(blocked.stdout.trim()).toMatch(/^\{"decision":"deny","reason":".+"\}$/u);

    const broken = runCli("{invalid");
    expect(broken.status).toBe(0);
    expect(broken.stderr).toBe("");
    expect(broken.stdout.trim()).toMatch(/^\{"decision":"deny","reason":".+"\}$/u);
  });
});
