import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

type ExpectedDecision = "ask" | "deny" | "force_ask";

interface HookResponse {
  readonly decision: string;
  readonly reason?: string;
}

interface Fixtures {
  readonly root: string;
  readonly featureRepository: string;
  readonly mainRepository: string;
  readonly masterRepository: string;
  readonly detachedRepository: string;
  readonly nonGitDirectory: string;
  readonly noJqBin: string;
  readonly noBunBin: string;
}

const HOOK_WRAPPER = path.resolve(import.meta.dirname, "git-guard.sh");
const HOOK_SCRIPT = path.resolve(import.meta.dirname, "git-guard.ts");

const resolveBinary = (name: string): string => {
  const found = (process.env["PATH"] ?? "")
    .split(path.delimiter)
    .map((entry) => path.join(entry, name))
    .find((candidate) => existsSync(candidate));
  assert.ok(found, `${name} binary must exist in PATH`);
  return found;
};

const GIT_BIN = resolveBinary("git");
const BASH_BIN = resolveBinary("bash");
const BUN_BIN = resolveBinary("bun");
const JQ_BIN = resolveBinary("jq");
const CAT_BIN = resolveBinary("cat");

const initRepository = (directory: string, branch: string): void => {
  mkdirSync(directory, { recursive: true });
  execFileSync(GIT_BIN, ["-C", directory, "init", "-q", "-b", branch]);
  execFileSync(GIT_BIN, ["-C", directory, "config", "user.name", "Test User"]);
  execFileSync(GIT_BIN, ["-C", directory, "config", "user.email", "test@example.com"]);
  writeFileSync(path.join(directory, "README.md"), "# test\n");
  execFileSync(GIT_BIN, ["-C", directory, "add", "README.md"]);
  execFileSync(GIT_BIN, ["-C", directory, "commit", "-q", "-m", "init"]);
};

const createFixtures = (): Fixtures => {
  const root = mkdtempSync(path.join(os.tmpdir(), "git-guard-spec-"));
  const featureRepository = path.join(root, "feature");
  const mainRepository = path.join(root, "main");
  const masterRepository = path.join(root, "master");
  const detachedRepository = path.join(root, "detached");
  const nonGitDirectory = path.join(root, "non-git");
  const noJqBin = path.join(root, "no-jq-bin");
  const noBunBin = path.join(root, "no-bun-bin");

  initRepository(featureRepository, "feature/DEV-14/add-git-guard-hook");
  initRepository(mainRepository, "main");
  initRepository(masterRepository, "master");
  initRepository(detachedRepository, "feature/temp");
  execFileSync(GIT_BIN, ["-C", detachedRepository, "checkout", "-q", "--detach", "HEAD"]);
  mkdirSync(nonGitDirectory, { recursive: true });
  mkdirSync(noJqBin, { recursive: true });
  symlinkSync(BASH_BIN, path.join(noJqBin, "bash"));
  mkdirSync(noBunBin, { recursive: true });
  symlinkSync(BASH_BIN, path.join(noBunBin, "bash"));
  symlinkSync(JQ_BIN, path.join(noBunBin, "jq"));
  symlinkSync(CAT_BIN, path.join(noBunBin, "cat"));

  return {
    root: root,
    featureRepository: featureRepository,
    mainRepository: mainRepository,
    masterRepository: masterRepository,
    detachedRepository: detachedRepository,
    nonGitDirectory: nonGitDirectory,
    noJqBin: noJqBin,
    noBunBin: noBunBin,
  };
};

const fixtures = createFixtures();

const parseHookOutput = (
  stdout: string,
  stderr: string,
  status: number | null,
  expectedDecision: ExpectedDecision,
): HookResponse => {
  assert.equal(status, 0, `expected exit code 0, got ${String(status)} (stderr=${stderr})`);
  assert.equal(stderr, "", `expected empty stderr, got: ${stderr}`);
  const lines = stdout.trimEnd().split("\n");
  assert.equal(lines.length, 1, `expected single-line JSON, got: ${stdout}`);
  const parsed = JSON.parse(stdout) as HookResponse;
  assert.equal(parsed.decision, expectedDecision, `unexpected output: ${stdout}`);
  if (expectedDecision === "ask") {
    assert.equal(stdout.trim(), '{"decision":"ask"}');
  } else {
    assert.equal(typeof parsed.reason, "string");
    assert.ok((parsed.reason ?? "").length > 0);
  }
  return parsed;
};

const runWrapperRaw = (
  rawInput: string,
  expectedDecision: ExpectedDecision,
  customPath?: string,
): HookResponse => {
  const result = spawnSync(BASH_BIN, [HOOK_WRAPPER], {
    input: rawInput,
    encoding: "utf8",
    env: customPath === undefined ? process.env : { ...process.env, PATH: customPath },
  });
  return parseHookOutput(result.stdout, result.stderr, result.status, expectedDecision);
};

const runWrapper = (
  commandLine: string,
  expectedDecision: ExpectedDecision,
  cwd: string = fixtures.featureRepository,
  customPath?: string,
): HookResponse =>
  runWrapperRaw(
    JSON.stringify({
      toolCall: { name: "run_command", args: { CommandLine: commandLine } },
      cwd: cwd,
    }),
    expectedDecision,
    customPath,
  );

const runScriptRaw = (rawInput: string, expectedDecision: ExpectedDecision): HookResponse => {
  const result = spawnSync(BUN_BIN, [HOOK_SCRIPT], {
    input: rawInput,
    encoding: "utf8",
    env: process.env,
  });
  return parseHookOutput(result.stdout, result.stderr, result.status, expectedDecision);
};

await Promise.all([
  describe("正常系コマンドは ask を返す", async () => {
    const allowCases: readonly (readonly [string, string])[] = [
      ["通常の git status", "git status"],
      ["コミットメッセージ内の危険オプション文字列", 'git commit -m "--no-verify -f -n main"'],
      ["ハイフン始まり文字列 -non-zero を含むメッセージ", 'git commit -m "fix -non-zero exit"'],
      ["ハイフン始まり文字列 -json-rpc を含むメッセージ", 'git commit -m "handle -json-rpc"'],
      ["値付き短オプション -F とファイル名の密着表記", "git commit -F" + "note.txt"],
      ["オプション終端以降のファイル名", 'git commit -m "add" -- -new-file.txt'],
      ["-m 値に n を密着指定", "git commit -mn"],
      ["--no-edit オプション", "git commit --no-edit"],
      ["オプション終端以降の -n ファイル名", "git commit -- -n"],
      [
        "クォート付きヒアドキュメント内の危険コマンド文字列",
        "gh pr create --body \"$(cat <<'EOF'\ngit push --force\nEOF\n)\"",
      ],
      ["feature ブランチでの git push -u origin HEAD", "git push -u origin HEAD"],
      ["feature ブランチへの明示 push", "git push -u origin feature/DEV-14/add-git-guard-hook"],
      ["ブランチ名に main を含む feature ブランチ", "git push origin feature/main-fix"],
      ["空ターゲットの削除記法は誤検知しない", 'git push origin :""'],
      ["git push -n（dry-run）", "git push -n"],
      ["git push --tags", "git push --tags"],
      ["--no-force-with-lease の明示無効化", "git push --no-force-with-lease origin feat"],
      ["--no-force-if-includes の明示無効化", "git push --no-force-if-includes origin feat"],
      ["commit 以外のサブコマンドの -n（log）", "git log -n 5"],
      ["commit 以外のサブコマンドの -n（merge）", "git merge -n feature/test"],
      ["commit 以外のサブコマンドの -n（clean）", "git clean -n"],
      ["git config --get による参照専用", "git config --get core.hooksPath"],
      ["git config --list による参照専用", "git config --list"],
      ["git config get サブコマンドによる参照専用", "git config get core.hooksPath"],
      ["LEFTHOOK=1 の明示有効化", 'LEFTHOOK=1 git commit -m "ok"'],
      ["LEFTHOOK=true の明示有効化", 'LEFTHOOK=true git commit -m "ok"'],
      ["対象外の gh stack submit", "gh stack submit"],
      ["対象外の gh stack push", "gh stack push"],
      ["git で終わる別コマンド名", "my" + "git push --force"],
      ["サブシェル区切りを挟む echo push", "(git status); echo push"],
      [
        "サブシェル内の cd は外側へ漏れない",
        `(cd "${fixtures.mainRepository}" && git status); git push`,
      ],
      [
        "git push の後に実行される cd は影響しない",
        `git push origin feat && cd "${fixtures.mainRepository}"`,
      ],
    ];

    await Promise.all(
      allowCases.map(([label, command]) =>
        it(label, () => {
          runWrapper(command, "ask");
        }),
      ),
    );

    await it("非 Git コマンド pnpm install は bun 不在環境でもファストパスで ask を返す", () => {
      runWrapper("pnpm install", "ask", fixtures.featureRepository, fixtures.noBunBin);
    });

    await it("run_command 以外のツール呼び出しは ask を返す", () => {
      runWrapperRaw(JSON.stringify({ toolCall: { name: "read_file", args: {} } }), "ask");
    });
  }),

  describe("フック回避・破壊的 push・保護ブランチは deny を返す", async () => {
    const denyCases: readonly (readonly [string, string, string?])[] = [
      ["git commit --no-verify", 'git commit --no-verify -m "x"'],
      ["git push --no-verify", "git push --no-verify origin feat"],
      ["git merge --no-verify", "git merge --no-verify feature/x"],
      ["git commit -n", "git commit -n"],
      ["git commit -an", "git commit -an"],
      ["git commit -anm", 'git commit -anm "msg"'],
      ["git commit -nam 密着", 'git commit -nam"msg"'],
      ["git commit -snm 密着", 'git commit -snm"msg"'],
      ["git commit -nm 密着", "git commit -nm" + "fix-bug"],
      ["クォート付き -n", 'git commit "-n" -m x'],
      ["セミコロン直前の -n", "git commit -m x -n; echo ok"],
      ["git am -n", "git am -n"],
      ["LEFTHOOK=0 前置", "LEFTHOOK=0 git commit -m x"],
      ["LEFTHOOK=false 前置", "LEFTHOOK=false git commit -m x"],
      ["LEFTHOOK= 空文字無効化", "LEFTHOOK= git commit -m x"],
      ["export LEFTHOOK=false", "export LEFTHOOK=false; git commit -m x"],
      ["env LEFTHOOK=0 経由", "env LEFTHOOK=0 git commit -m x"],
      ["LEFTHOOK_EXCLUDE 前置", "LEFTHOOK_EXCLUDE=lint-staged git commit -m x"],
      ["export LEFTHOOK_EXCLUDE", "export LEFTHOOK_EXCLUDE=all"],
      ["git -c core.hooksPath", "git -c core.hooksPath=/dev/null commit -m x"],
      ["git -c 小文字の hooks 設定", "git -c core.hooks" + "path=/dev/null commit -m x"],
      ["git --config-env による hooksPath", "git --config-env=core.hooksPath=HOOKS commit -m x"],
      ["git config による hooksPath 書き換え", "git config core.hooksPath /dev/null"],
      [
        "GIT_CONFIG_PARAMETERS による hooksPath",
        "GIT_CONFIG_PARAMETERS=\"'core.hooksPath=/dev/null'\" git commit -m x",
      ],
      ["GIT_CONFIG_KEY_0 による hooksPath", "GIT_CONFIG_KEY_0=core.hooksPath git commit -m x"],
      ["バックスラッシュ付き git 呼び出し", String.raw`\git commit -n -m x`],
      ["フルパス /usr/bin/git 呼び出し", "/usr/bin/git commit -n -m x"],
      ["command ラッパー経由", "command git commit -n -m x"],
      ["exec ラッパー経由", "exec git commit -n -m x"],
      ["bash -c 内のフック回避", "bash -c 'git commit -n -m x'"],
      ["sh -lc 内の強制 push", "sh -lc 'git push --force'"],
      ["非クォートヒアドキュメント内のコマンド置換", "cat <<EOF\n$(git push --force)\nEOF"],
      ["if 文内の破壊的 push", "if true; then git push --force; fi"],
      ["for 文内の破壊的 push", "for item in 1; do git push -f; done"],
      ["バッククォートコマンド置換内の強制 push", "echo `git push --force`"],
      ["git push --force", "git push --force"],
      ["git push -f", "git push -f"],
      ["git push -uf 結合短オプション", "git push -uf"],
      ["git push -nf 結合短オプション", "git push -nf"],
      ["git push --delete", "git push --delete origin feat"],
      ["git push -d", "git push -d origin feat"],
      ["git push --mirror", "git push --mirror"],
      ["先頭 + の強制仕様", "git push origin +feat"],
      ["先頭 : の削除仕様", "git push origin :feat"],
      ["引用符付き削除仕様", 'git push origin :"feat"'],
      ["引用符付き強制仕様", 'git push origin +"feat"'],
      ["変数展開付き削除仕様", 'git push origin :"$BRANCH"'],
      ["変数展開付き強制仕様", 'git push origin +"$BRANCH"'],
      ["空引用符前置の削除仕様", 'git push origin "":feat'],
      ["シングルクォート前置の削除仕様", "git push origin '':'feat'"],
      ["保護ブランチ main 宛て", "git push origin main"],
      ["保護ブランチ HEAD:main 宛て", "git push origin HEAD:main"],
      ["保護ブランチ refs/heads/master 宛て", "git push origin refs/heads/master"],
      ["動的ソースから main 宛て", 'git push origin "$BRANCH:main"'],
      ["--repo 指定時の main 宛て", "git push --repo=origin main"],
      ["サブコマンド前にコマンド置換を含む -C と --force", 'git -C "$(pwd)" push --force'],
      ["サブコマンド前にコマンド置換を含む -C と main", 'git -C "$(pwd)" push origin main'],
      [
        "サブコマンド前に括弧付き -c オプションを含む --force",
        'git -c user.name="Bot (CI)" push --force',
      ],
      ["main ブランチ上での git push", "git push", fixtures.mainRepository],
      ["master ブランチ上での git push", "git push", fixtures.masterRepository],
      ["main ブランチ上のサブシェル (git push)", "(git push)", fixtures.mainRepository],
      [
        "優先順位: --force-with-lease より main 宛て deny 優先",
        "git push --force-with-lease origin main",
      ],
      [
        "優先順位: --force-with-lease より --force 優先",
        "git push --force-with-lease --force origin feat",
      ],
      ["優先順位: -C より --force 優先", `git -C "${fixtures.mainRepository}" push --force`],
      [
        "優先順位: main ブランチ上で --force-with-lease より deny 優先",
        "git push --force-with-lease",
        fixtures.mainRepository,
      ],
      [
        "優先順位: main ブランチ上で --all より deny 優先",
        "git push --all",
        fixtures.mainRepository,
      ],
      ["優先順位: 動的仕様と main 宛ての併記は deny 優先", 'git push origin "$BRANCH" HEAD:main'],
    ];

    await Promise.all(
      denyCases.map(([label, command, cwd]) =>
        it(label, () => {
          runWrapper(command, "deny", cwd ?? fixtures.featureRepository);
        }),
      ),
    );

    await it("git push 時に cwd と workspacePaths が両方欠落していれば deny を返す", () => {
      runWrapperRaw(
        JSON.stringify({ toolCall: { name: "run_command", args: { CommandLine: "git push" } } }),
        "deny",
      );
    });

    await it("git push 時に cwd が空文字かつ workspacePaths 欠落なら deny を返す", () => {
      runWrapperRaw(
        JSON.stringify({
          toolCall: { name: "run_command", args: { CommandLine: "git push" } },
          cwd: "",
        }),
        "deny",
      );
    });

    await it("git push 時に cwd が不存在ディレクトリなら deny を返す", () => {
      runWrapper("git push", "deny", path.join(fixtures.root, "missing-directory"));
    });

    await it("cwd が空文字でも workspacePaths[0] が main リポジトリなら deny を返す", () => {
      runWrapperRaw(
        JSON.stringify({
          toolCall: { name: "run_command", args: { CommandLine: "git push" } },
          cwd: "",
          workspacePaths: [fixtures.mainRepository],
        }),
        "deny",
      );
    });
  }),

  describe("要確認オプションや判定不能条件は force_ask を返す", async () => {
    const askCases: readonly (readonly [string, string, string?])[] = [
      ["--force-with-lease 単体", "git push --force-with-lease origin feat"],
      ["ダブルクォート付き --force-with-lease", 'git push --force-with-lease="feat" origin feat'],
      ["シングルクォート付き --force-with-lease", "git push --force-with-lease='feat' origin feat"],
      [
        "コロンを含む --force-with-lease 値",
        'git push --force-with-lease="refs/heads/feat:abc" origin feat',
      ],
      ["変数展開付き --force-with-lease 値", 'git push --force-with-lease="$BRANCH" origin feat'],
      ["空文字付き --force-with-lease 値", 'git push --force-with-lease="" origin feat'],
      [
        "リダイレクト直結の --force-with-lease",
        'git push --force-with-lease="feat">/dev/null origin feat',
      ],
      ["--force-if-includes", "git push --force-if-includes origin feat"],
      ["--all", "git push --all"],
      ["--branches", "git push --branches"],
      ["git -C による別リポジトリ切替", `git -C "${fixtures.mainRepository}" push`],
      ["先行 cd による作業ディレクトリ切替", `cd "${fixtures.mainRepository}" && git push`],
      ["先行 pushd による作業ディレクトリ切替", `pushd "${fixtures.mainRepository}" && git push`],
      [
        "env --chdir による作業ディレクトリ切替",
        `env --chdir="${fixtures.mainRepository}" git push`,
      ],
      ["--git-dir によるリポジトリ切替", `git --git-dir="${fixtures.mainRepository}/.git" push`],
      [
        "GIT_DIR 環境変数によるリポジトリ切替",
        `GIT_DIR="${fixtures.mainRepository}/.git" git push`,
      ],
      [
        "main リポジトリから -C で feature リポジトリへ push",
        `git -C "${fixtures.featureRepository}" push -u origin feat`,
        fixtures.mainRepository,
      ],
      ["detached HEAD での git push", "git push", fixtures.detachedRepository],
      ["非 Git ディレクトリでの git push", "git push", fixtures.nonGitDirectory],
      ["動的変数のみの push 先指定", 'git push origin "$BRANCH"'],
      ["動的ソースから feat 宛て（削除誤検知しない）", 'git push origin "$BRANCH:feat"'],
      ["ワイルドカードを含む push 先指定", 'git push origin "feature/*"'],
    ];

    await Promise.all(
      askCases.map(([label, command, cwd]) =>
        it(label, () => {
          runWrapper(command, "force_ask", cwd ?? fixtures.featureRepository);
        }),
      ),
    );

    await it("動的な bash -c 引数は本体スクリプト直接実行で force_ask を返す", () => {
      runScriptRaw(
        JSON.stringify({
          toolCall: { name: "run_command", args: { CommandLine: 'bash -c "$DYNAMIC_GIT"' } },
          cwd: fixtures.featureRepository,
        }),
        "force_ask",
      );
    });
  }),

  describe("異常入力と依存不在時は fail-closed で deny を返す", async () => {
    await it("空の標準入力は deny を返す", () => {
      runWrapperRaw("", "deny");
    });

    await it("不正 JSON は deny を返す", () => {
      runWrapperRaw("{not-json", "deny");
    });

    await it("CommandLine 欠落は deny を返す", () => {
      runWrapperRaw(JSON.stringify({ toolCall: { name: "run_command", args: {} } }), "deny");
    });

    await it("空白のみの CommandLine は deny を返す", () => {
      runWrapper("   ", "deny");
    });

    await it("数値の CommandLine は deny を返す", () => {
      runWrapperRaw(
        JSON.stringify({ toolCall: { name: "run_command", args: { CommandLine: 123 } } }),
        "deny",
      );
    });

    await it("未閉じクォートの構文エラーは fail-closed で deny を返す", () => {
      runWrapper('git push origin "unterminated', "deny");
    });

    await it("jq 不在の最小 PATH では fail-closed で deny を返す", () => {
      runWrapper("git status", "deny", fixtures.featureRepository, fixtures.noJqBin);
    });

    await it("bun 不在の最小 PATH で git コマンドは fail-closed で deny を返す", () => {
      runWrapper("git status", "deny", fixtures.featureRepository, fixtures.noBunBin);
    });

    await it("本体スクリプト直接実行でも空入力と未閉じクォートは fail-closed で deny を返す", () => {
      runScriptRaw("", "deny");
      runScriptRaw(
        JSON.stringify({
          toolCall: { name: "run_command", args: { CommandLine: 'git commit -m "unterminated' } },
          cwd: fixtures.featureRepository,
        }),
        "deny",
      );
    });
  }),
]).finally(() => {
  rmSync(fixtures.root, { recursive: true, force: true });
});
