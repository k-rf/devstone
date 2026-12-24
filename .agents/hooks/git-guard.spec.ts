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

const [GIT_BIN, BASH_BIN, BUN_BIN, JQ_BIN, CAT_BIN] = [
  resolveBinary("git"),
  resolveBinary("bash"),
  resolveBinary("bun"),
  resolveBinary("jq"),
  resolveBinary("cat"),
];

const initRepository = (directory: string, branch: string): void => {
  mkdirSync(directory, { recursive: true });
  execFileSync(GIT_BIN, ["-C", directory, "init", "-q", "-b", branch]);
  execFileSync(GIT_BIN, ["-C", directory, "config", "user.name", "Test User"]);
  execFileSync(GIT_BIN, ["-C", directory, "config", "user.email", "test@example.com"]);
  writeFileSync(path.join(directory, "README.md"), "# test\n");
  execFileSync(GIT_BIN, ["-C", directory, "add", "README.md"]);
  execFileSync(GIT_BIN, ["-C", directory, "commit", "-q", "-m", "init"]);
};

const createFixtures = () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "git-guard-spec-"));
  const directories = {
    root: root,
    feature: path.join(root, "feature"),
    main: path.join(root, "main"),
    master: path.join(root, "master"),
    detached: path.join(root, "detached"),
    nonGit: path.join(root, "non-git"),
    noJqBin: path.join(root, "no-jq-bin"),
    noBunBin: path.join(root, "no-bun-bin"),
  };
  initRepository(directories.feature, "feature/DEV-14/add-git-guard-hook");
  initRepository(directories.main, "main");
  initRepository(directories.master, "master");
  initRepository(directories.detached, "feature/temp");
  execFileSync(GIT_BIN, ["-C", directories.detached, "checkout", "-q", "--detach", "HEAD"]);
  mkdirSync(directories.nonGit, { recursive: true });
  mkdirSync(directories.noJqBin, { recursive: true });
  symlinkSync(BASH_BIN, path.join(directories.noJqBin, "bash"));
  mkdirSync(directories.noBunBin, { recursive: true });
  symlinkSync(BASH_BIN, path.join(directories.noBunBin, "bash"));
  symlinkSync(JQ_BIN, path.join(directories.noBunBin, "jq"));
  symlinkSync(CAT_BIN, path.join(directories.noBunBin, "cat"));
  return directories;
};

const fixtures = createFixtures();

const assertOutput = (
  stdout: string,
  stderr: string,
  status: number | null,
  expected: ExpectedDecision,
): HookResponse => {
  assert.equal(status, 0, `expected exit code 0, got ${String(status)} (stderr=${stderr})`);
  assert.equal(stderr, "", `expected empty stderr, got: ${stderr}`);
  assert.equal(stdout.trimEnd().split("\n").length, 1, `expected single-line JSON: ${stdout}`);
  const parsed = JSON.parse(stdout) as HookResponse;
  assert.equal(parsed.decision, expected, `unexpected output: ${stdout}`);
  if (expected === "ask") {
    assert.equal(stdout.trim(), '{"decision":"ask"}');
  } else {
    assert.ok(typeof parsed.reason === "string" && parsed.reason.length > 0);
  }
  return parsed;
};

const payload = (commandLine: string, cwd: string = fixtures.feature): string =>
  JSON.stringify({
    toolCall: { name: "run_command", args: { CommandLine: commandLine } },
    cwd: cwd,
  });

const runRaw = (
  rawInput: string,
  expected: ExpectedDecision,
  options: { readonly direct?: boolean; readonly customPath?: string } = {},
): HookResponse => {
  const binary = options.direct ? BUN_BIN : BASH_BIN;
  const target = options.direct ? HOOK_SCRIPT : HOOK_WRAPPER;
  const environment =
    options.customPath === undefined ? process.env : { ...process.env, PATH: options.customPath };
  const result = spawnSync(binary, [target], {
    input: rawInput,
    encoding: "utf8",
    env: environment,
  });
  return assertOutput(result.stdout, result.stderr, result.status, expected);
};

const runCases = (
  cases: readonly (readonly [string, string, string?])[],
  expected: ExpectedDecision,
) =>
  cases.map(([label, command, cwd]) =>
    it(label, () => {
      runRaw(payload(command, cwd), expected);
    }),
  );

await Promise.all([
  describe("正常系コマンドは ask を返す", async () => {
    const cases: readonly (readonly [string, string])[] = [
      ["通常の git status", "git status"],
      ["コミットメッセージ内の危険オプション文字列", 'git commit -m "--no-verify -f -n main"'],
      ["ハイフン始まり文字列 -non-zero を含むメッセージ", 'git commit -m "fix -non-zero exit"'],
      ["ハイフン始まり文字列 -json-rpc を含むメッセージ", 'git commit -m "handle -json-rpc"'],
      ["値付き短オプション -F とファイル名の密着表記", "git commit -F" + "note.txt"],
      ["オプション終端以降のファイル名", 'git commit -m "add" -- -new-file.txt'],
      ["-m 値に n を密着指定", "git commit -mn"],
      ["commit -m 値の -n は誤検知しない", 'git commit -m "-n"'],
      ["merge -m 値の --no-verify は誤検知しない", 'git merge -m "--no-verify" feat'],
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
      ["LEFTHOOK=1 の明示有効化", 'LEFTHOOK=1 git commit -m "ok"'],
      ["LEFTHOOK=true の明示有効化", 'LEFTHOOK=true git commit -m "ok"'],
      ["空文字の LEFTHOOK_EXCLUDE= は除外指定なし", 'LEFTHOOK_EXCLUDE= git commit -m "ok"'],
      ["対象外の gh stack submit", "gh stack submit"],
      ["対象外の gh stack push", "gh stack push"],
      ["git で終わる別コマンド名", "my" + "git push --force"],
      ["サブシェル区切りを挟む echo push", "(git status); echo push"],
      [
        "git push の後に実行される cd は影響しない",
        `git push origin feat && cd "${fixtures.main}"`,
      ],
      ["git や lefthook を含まない bash -c リテラル", "bash -c 'echo hello'"],
      ["git や lefthook を含まない sh -c リテラル", "sh -c 'echo ok'"],
      ["-o オプション付きで危険語を含まない bash -c リテラル", "bash -o err" + "exit -c 'echo ok'"],
    ];

    await Promise.all([
      ...runCases(cases, "ask"),
      it("非 Git コマンド pnpm install は bun 不在でもファストパスで ask を返す", () => {
        runRaw(payload("pnpm install"), "ask", { customPath: fixtures.noBunBin });
      }),
      it("sh を含む一般単語コマンドは bun 不在でもファストパスで ask を返す", () => {
        runRaw(payload("pnpm publish --dry-run"), "ask", { customPath: fixtures.noBunBin });
      }),
      it("run_command 以外のツール呼び出しは ask を返す", () => {
        runRaw(JSON.stringify({ toolCall: { name: "read_file", args: {} } }), "ask");
      }),
      it("cwd が空文字でも workspacePaths[0] が feature リポジトリなら ask を返す", () => {
        runRaw(
          JSON.stringify({
            toolCall: { name: "run_command", args: { CommandLine: "git push -u origin HEAD" } },
            cwd: "",
            workspacePaths: [fixtures.feature],
          }),
          "ask",
        );
      }),
    ]);
  }),

  describe("フック回避・破壊的 push・保護ブランチは deny を返す", async () => {
    const cases: readonly (readonly [string, string, string?])[] = [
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
      ["git am -m -n", "git am -m -n patch.mbox"],
      ["git am -mn 結合", "git am -mn patch.mbox"],
      ["git rebase -m --no-verify", "git rebase -m --no-verify main"],
      ["LEFTHOOK=0 前置", "LEFTHOOK=0 git commit -m x"],
      ["LEFTHOOK=false 前置", "LEFTHOOK=false git commit -m x"],
      ["LEFTHOOK= 空文字無効化", "LEFTHOOK= git commit -m x"],
      ["LEFTHOOK への動的変数代入", "LEFTHOOK=$X git commit -m x"],
      ["LEFTHOOK へのコマンド置換代入", "LEFTHOOK=$(echo 0) git commit -m x"],
      ["export LEFTHOOK=false", "export LEFTHOOK=false; git commit -m x"],
      ["LEFTHOOK_EXCLUDE 前置", "LEFTHOOK_EXCLUDE=lint-staged git commit -m x"],
      ["export LEFTHOOK_EXCLUDE", "export LEFTHOOK_EXCLUDE=all"],
      ["git -c core.hooksPath", "git -c core.hooksPath=/dev/null commit -m x"],
      ["git -c 小文字の hooks 設定", "git -c core.hooks" + "path=/dev/null commit -m x"],
      ["git -c 密着の hooks 設定", "git -c" + "core.hooksPath=/dev/null commit -m x"],
      ["バックスラッシュ付き git 呼び出し", String.raw`\git commit -n -m x`],
      ["フルパス /usr/bin/git 呼び出し", "/usr/bin/git commit -n -m x"],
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
      ["動的ソースから feat 宛て（安全側 deny）", 'git push origin "$BRANCH:feat"'],
      ["--repo 指定時の main 宛て", "git push --repo=origin main"],
      ["サブコマンド前にコマンド置換を含む -C と --force", 'git -C "$(pwd)" push --force'],
      ["サブコマンド前にコマンド置換を含む -C と main", 'git -C "$(pwd)" push origin main'],
      [
        "サブコマンド前に括弧付き -c オプションを含む --force",
        'git -c user.name="Bot (CI)" push --force',
      ],
      ["main ブランチ上での git push", "git push", fixtures.main],
      ["master ブランチ上での git push", "git push", fixtures.master],
      ["main ブランチ上のサブシェル (git push)", "(git push)", fixtures.main],
      [
        "優先順位: --force-with-lease より main 宛て deny 優先",
        "git push --force-with-lease origin main",
      ],
      [
        "優先順位: --force-with-lease より --force 優先",
        "git push --force-with-lease --force origin feat",
      ],
      ["優先順位: -C より --force 優先", `git -C "${fixtures.main}" push --force`],
      [
        "優先順位: main 上で --force-with-lease より deny 優先",
        "git push --force-with-lease",
        fixtures.main,
      ],
      ["優先順位: main 上で --all より deny 優先", "git push --all", fixtures.main],
      ["優先順位: 動的仕様と main 宛ての併記は deny 優先", 'git push origin "$BRANCH" HEAD:main'],
    ];

    const cwdCases: readonly (readonly [string, string])[] = [
      [
        "git push 時に cwd と workspacePaths が両方欠落",
        JSON.stringify({ toolCall: { name: "run_command", args: { CommandLine: "git push" } } }),
      ],
      [
        "git push 時に cwd が空文字かつ workspacePaths 欠落",
        JSON.stringify({
          toolCall: { name: "run_command", args: { CommandLine: "git push" } },
          cwd: "",
        }),
      ],
      [
        "git push 時に cwd が不存在ディレクトリ",
        payload("git push", path.join(fixtures.root, "missing-directory")),
      ],
      [
        "toolCall.name が空文字でも危険コマンドはスキップせず deny を返す",
        JSON.stringify({
          toolCall: { name: "", args: { CommandLine: "git push --force" } },
          cwd: fixtures.feature,
        }),
      ],
    ];

    await Promise.all([
      ...runCases(cases, "deny"),
      ...cwdCases.map(([label, rawInput]) =>
        it(label, () => {
          runRaw(rawInput, "deny");
        }),
      ),
      it("cwd が空文字でも workspacePaths[0] が main リポジトリなら保護ブランチ理由で deny を返す", () => {
        const response = runRaw(
          JSON.stringify({
            toolCall: { name: "run_command", args: { CommandLine: "git push" } },
            cwd: "",
            workspacePaths: [fixtures.main],
          }),
          "deny",
        );
        assert.match(response.reason ?? "", /保護ブランチ \(main\)/u);
      }),
    ]);
  }),

  describe("要確認オプションや判定不能条件は force_ask を返す", async () => {
    const cases: readonly (readonly [string, string, string?])[] = [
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
      ["git -C による別リポジトリ切替", `git -C "${fixtures.main}" push`],
      ["コマンド置換付き git -C によるリポジトリ切替", 'git -C "$(pwd)" push'],
      ["先行 cd による作業ディレクトリ切替", `cd "${fixtures.main}" && git push`],
      [
        "サブシェル内 cd の後の git push（安全側 force_ask）",
        `(cd "${fixtures.main}" && git status); git push`,
      ],
      ["--git-dir によるリポジトリ切替", `git --git-dir="${fixtures.main}/.git" push`],
      ["--work-tree による作業ツリー切替", `git --work-tree="${fixtures.main}" push`],
      ["GIT_DIR 環境変数によるリポジトリ切替", `GIT_DIR="${fixtures.main}/.git" git push`],
      [
        "main から -C で feature へ push",
        `git -C "${fixtures.feature}" push -u origin feat`,
        fixtures.main,
      ],
      ["detached HEAD での git push", "git push", fixtures.detached],
      ["非 Git ディレクトリでの git push", "git push", fixtures.nonGit],
      ["動的変数のみの push 先指定", 'git push origin "$BRANCH"'],
      ["ワイルドカードを含む push 先指定", 'git push origin "feature/*"'],
      ["git を含む bash -c 文字列実行", "bash -c 'git commit -n -m x'"],
      ["git を含む sh -lc 文字列実行", "sh -lc 'git push --force'"],
      ["lefthook を含む bash -c 文字列実行", "bash -c 'LEFTHOOK=0 echo x'"],
      ["動的な bash -c 引数", 'bash -c "$CMD"'],
      ["動的な sh -c 引数", 'sh -c "$SCRIPT"'],
      ["フルパス /bin/bash の動的 -c 引数", '/bin/bash -c "$CMD"'],
      ["-- 終端付きの bash -c 文字列実行", "bash -c -- 'git push --force'"],
      ["-o オプション前置の bash -c 文字列実行", "bash -o err" + "exit -c 'git push --force'"],
      ["-- 終端付きの動的 sh -c 引数", 'sh -c -- "$CMD"'],
      ["-co 結合オプション付きの bash 文字列実行", "bash -co err" + "exit 'git push --force'"],
    ];

    await Promise.all(runCases(cases, "force_ask"));
  }),

  describe("異常入力と依存不在時は fail-closed で deny を返す", async () => {
    const cases: readonly (readonly [
      string,
      string,
      { readonly direct?: boolean; readonly customPath?: string }?,
    ])[] = [
      ["空の標準入力", ""],
      ["不正 JSON", "{not-json"],
      ["CommandLine 欠落", JSON.stringify({ toolCall: { name: "run_command", args: {} } })],
      ["空白のみの CommandLine", payload("   ")],
      [
        "数値の CommandLine",
        JSON.stringify({ toolCall: { name: "run_command", args: { CommandLine: 123 } } }),
      ],
      ["未閉じクォートの構文エラー", payload('git push origin "unterminated')],
      ["jq 不在の最小 PATH", payload("git status"), { customPath: fixtures.noJqBin }],
      [
        "bun 不在の最小 PATH で git コマンド",
        payload("git status"),
        { customPath: fixtures.noBunBin },
      ],
      ["本体直接実行での空入力", "", { direct: true }],
      ["本体直接実行での未閉じクォート", payload('git commit -m "unterminated'), { direct: true }],
    ];

    await Promise.all(
      cases.map(([label, rawInput, options]) =>
        it(label, () => {
          runRaw(rawInput, "deny", options);
        }),
      ),
    );
  }),
]).finally(() => {
  rmSync(fixtures.root, { recursive: true, force: true });
});
