import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { describe, it } from "node:test";

import { evaluateCommand } from "./git-guard";

const FEATURE_DIR = "/repo/feature";
const MAIN_DIR = "/repo/main";
const AGENTS_DIR = path.resolve(import.meta.dirname, "../.agents");

const resolveMockBranch = (directory?: string): string => {
  if (directory === MAIN_DIR) {
    return "main";
  }
  return directory === FEATURE_DIR ? "feature/DEV-14/git-guard-hook" : "";
};

const payload = (commandLine: string, cwd: string = FEATURE_DIR): string =>
  JSON.stringify({
    toolCall: { name: "run_command", args: { CommandLine: commandLine } },
    cwd: cwd,
  });

const runCli = (rawInput: string) =>
  spawnSync(process.execPath, ["../scripts/git-guard.ts"], {
    cwd: AGENTS_DIR,
    input: rawInput,
    encoding: "utf8",
  });

await Promise.all([
  describe("正常系コマンドは ask を返す", async () => {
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

    await Promise.all([
      ...cases.map(([label, command]) =>
        it(label, () => {
          assert.deepEqual(evaluateCommand(payload(command), resolveMockBranch), {
            decision: "ask",
          });
        }),
      ),
      it("run_command 以外のツール呼び出しは ask を返す", () => {
        const raw = JSON.stringify({ toolCall: { name: "read_file", args: {} } });
        assert.deepEqual(evaluateCommand(raw, resolveMockBranch), { decision: "ask" });
      }),
      it("cwd が空でも workspacePaths[0] が feature なら ask を返す", () => {
        const raw = JSON.stringify({
          toolCall: { name: "run_command", args: { CommandLine: "git push -u origin HEAD" } },
          cwd: "",
          workspacePaths: [FEATURE_DIR],
        });
        assert.deepEqual(evaluateCommand(raw, resolveMockBranch), { decision: "ask" });
      }),
    ]);
  }),

  describe("フック回避・破壊的 push・保護ブランチ・異常入力は deny を返す", async () => {
    const cases: readonly (readonly [string, string, string?])[] = [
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
      ["main ブランチ上での git push", "git push", MAIN_DIR],
      ["main 上で --force-with-lease より deny 優先", "git push --force-with-lease", MAIN_DIR],
    ];

    await Promise.all([
      ...cases.map(([label, command, cwd]) =>
        it(label, () => {
          const result = evaluateCommand(payload(command, cwd), resolveMockBranch);
          assert.equal(result.decision, "deny");
          assert.ok(result.reason);
        }),
      ),
      it("cwd が空でも workspacePaths[0] が main なら保護ブランチ理由で deny を返す", () => {
        const raw = JSON.stringify({
          toolCall: { name: "run_command", args: { CommandLine: "git push" } },
          cwd: "",
          workspacePaths: [MAIN_DIR],
        });
        const result = evaluateCommand(raw, resolveMockBranch);
        assert.equal(result.decision, "deny");
        assert.match(result.reason ?? "", /保護ブランチ \(main\)/u);
      }),
      it("toolCall.name が空文字でも危険コマンドは deny を返す", () => {
        const raw = JSON.stringify({
          toolCall: { name: "", args: { CommandLine: "git push --force" } },
          cwd: FEATURE_DIR,
        });
        assert.equal(evaluateCommand(raw, resolveMockBranch).decision, "deny");
      }),
      it("不正 JSON や欠落入力は fail-closed で deny を返す", () => {
        assert.equal(evaluateCommand("", resolveMockBranch).decision, "deny");
        assert.equal(evaluateCommand("{not-json", resolveMockBranch).decision, "deny");
        assert.equal(
          evaluateCommand(
            JSON.stringify({ toolCall: { name: "run_command", args: {} } }),
            resolveMockBranch,
          ).decision,
          "deny",
        );
      }),
    ]);
  }),

  describe("要確認オプションや送信先不明の git push は force_ask を返す", async () => {
    const cases: readonly (readonly [string, string, string?])[] = [
      ["--force-with-lease", "git push --force-with-lease origin feat"],
      ["--force-if-includes", "git push --force-if-includes origin feat"],
      ["--all", "git push --all"],
      ["--branches", "git push --branches"],
      ["先行 cd による作業ディレクトリ切替", `cd "${MAIN_DIR}" && git push`],
      ["git -C による別リポジトリ切替", `git -C "${MAIN_DIR}" push`],
      ["--git-dir によるリポジトリ切替", `git --git-dir="${MAIN_DIR}/.git" push`],
      ["ブランチ取得不能（detached HEAD / 非 Git）", "git push", "/repo/unknown"],
    ];

    await Promise.all(
      cases.map(([label, command, cwd]) =>
        it(label, () => {
          const result = evaluateCommand(payload(command, cwd), resolveMockBranch);
          assert.equal(result.decision, "force_ask");
          assert.ok(result.reason);
        }),
      ),
    );
  }),

  describe("CLI 直接起動で単一行 JSON を返す", async () => {
    await it("通常コマンドと危険コマンドと不正 JSON で期待通りの終了コード 0 JSON を返す", () => {
      const normal = runCli(payload("pnpm install"));
      assert.equal(normal.status, 0);
      assert.equal(normal.stderr, "");
      assert.equal(normal.stdout.trim(), '{"decision":"ask"}');

      const blocked = runCli(payload("git push --force"));
      assert.equal(blocked.status, 0);
      assert.equal(blocked.stderr, "");
      assert.match(blocked.stdout.trim(), /^\{"decision":"deny","reason":".+"\}$/u);

      const broken = runCli("{invalid");
      assert.equal(broken.status, 0);
      assert.equal(broken.stderr, "");
      assert.match(broken.stdout.trim(), /^\{"decision":"deny","reason":".+"\}$/u);
    });
  }),
]);
