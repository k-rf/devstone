import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { parseArgs, type ParseArgsOptionsConfig } from "node:util";

import { parse } from "sh-syntax/sync";

type GuardDecision =
  | { readonly decision: "ask" }
  | { readonly decision: "force_ask"; readonly reason: string }
  | { readonly decision: "deny"; readonly reason: string };
interface WordInfo {
  readonly text: string;
  readonly isDynamic: boolean;
}
interface State {
  readonly decision: GuardDecision;
  readonly changed: boolean;
  readonly directory: string | undefined;
}

const ASK: GuardDecision = { decision: "ask" };
const RANK = { ask: 0, force_ask: 1, deny: 2 } as const;
const PROTECTED = new Set(["main", "master"]);
const SHELLS = new Set(["sh", "bash", "zsh", "dash"]);
const DENY_PUSH = new Set(["force", "delete", "mirror"]);
const ASK_PUSH = new Set(["force-with-lease", "force-if-includes", "all", "branches"]);
const HOOKS_PATH = "core.hooks" + "path";
const HOOK_DENY = "フック回避の Git 操作は禁止されています。";
const PUSH_DENY = "破壊的または保護ブランチへの git push は禁止されています。";
const flag = (short: string, type: "boolean" | "string" = "string") => ({
  type: type,
  short: short,
});
const MESSAGE_OPTIONS: Readonly<ParseArgsOptionsConfig> = { message: flag("m"), file: flag("F") };
const AM_OPTIONS: Readonly<ParseArgsOptionsConfig> = { "no-verify": flag("n", "boolean") };
const COMMIT_OPTIONS: Readonly<ParseArgsOptionsConfig> = {
  ...MESSAGE_OPTIONS,
  ...AM_OPTIONS,
  "reuse-message": flag("C"),
  "reedit-message": flag("c"),
  template: flag("t"),
};
const SUBCOMMAND_OPTIONS: ReadonlyMap<string, Readonly<ParseArgsOptionsConfig>> = new Map([
  ["commit", COMMIT_OPTIONS],
  ["am", AM_OPTIONS],
  ["merge", MESSAGE_OPTIONS],
  ["tag", MESSAGE_OPTIONS],
]);
const PUSH_OPTIONS: Readonly<ParseArgsOptionsConfig> = {
  force: flag("f", "boolean"),
  delete: flag("d", "boolean"),
  "push-option": flag("o"),
  repo: { type: "string" },
};

const deny = (reason: string): GuardDecision => ({ decision: "deny", reason: reason });
const forceAsk = (reason: string): GuardDecision => ({ decision: "force_ask", reason: reason });
const higher = (a: GuardDecision, b: GuardDecision): GuardDecision =>
  RANK[b.decision] > RANK[a.decision] ? b : a;
const merge = (state: State, decision: GuardDecision, changed = false): State => ({
  decision: higher(state.decision, decision),
  changed: state.changed || changed,
  directory: state.directory,
});
const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && Boolean(value) && !Array.isArray(value);

const evalWord = (node: unknown, quoted = false): WordInfo => {
  if (!isRecord(node)) {
    return { text: "", isDynamic: false };
  }
  const value = node["value"];
  if (node["type"] === "Lit" && typeof value === "string") {
    const pattern = quoted ? /\\(["\\$`])/gu : /\\(.)/gsu;
    return { text: value.replaceAll(pattern, "$1"), isDynamic: false };
  }
  if (node["type"] === "SglQuoted" && typeof value === "string") {
    return { text: value, isDynamic: false };
  }
  if (!Array.isArray(node["parts"])) {
    return { text: "", isDynamic: true };
  }
  const inner = quoted || node["type"] === "DblQuoted";
  return node["parts"].reduce<WordInfo>(
    (accumulator, part) => {
      const next = evalWord(part, inner);
      return {
        text: accumulator.text + next.text,
        isDynamic: accumulator.isDynamic || next.isDynamic,
      };
    },
    { text: "", isDynamic: false },
  );
};

const checkAssign = (node: Readonly<Record<string, unknown>>, state: State): State => {
  const nameNode = node["name"];
  if (node["naked"] === true || !isRecord(nameNode) || typeof nameNode["value"] !== "string") {
    return state;
  }
  const key = nameNode["value"].toLowerCase();
  const value = isRecord(node["value"]) ? evalWord(node["value"]) : undefined;
  const text = value ? value.text.toLowerCase() : "";
  if (key === "lefthook") {
    const disabled = !value || value.isDynamic || text === "" || text === "0" || text === "false";
    return merge(state, disabled ? deny(HOOK_DENY) : ASK);
  }
  if (key === "lefthook_exclude" && value && (value.isDynamic || text !== "")) {
    return merge(state, deny(HOOK_DENY));
  }
  return merge(state, ASK, key === "git_dir");
};

const scanGitGlobals = (
  words: readonly WordInfo[],
  index: number,
  state: State,
): readonly [State, string | undefined, readonly WordInfo[]] => {
  const current = words[index];
  if (!current || current.text === "--") {
    return [state, undefined, []];
  }
  const text = current.text;
  if (!text.startsWith("-") || text === "-") {
    return [state, text, words.slice(index + 1)];
  }
  if (/^(?:-C|--git-dir|--work-tree)(?:=|$)/u.test(text) || text.startsWith("-C")) {
    const step = text === "-C" || text === "--git-dir" || text === "--work-tree" ? 2 : 1;
    return scanGitGlobals(words, index + step, merge(state, ASK, true));
  }
  if (text.startsWith("-c")) {
    const raw = (text === "-c" ? (words[index + 1]?.text ?? "") : text.slice(2)).toLowerCase();
    const next = raw === HOOKS_PATH || raw.startsWith(`${HOOKS_PATH}=`) ? deny(HOOK_DENY) : ASK;
    return scanGitGlobals(words, index + (text === "-c" ? 2 : 1), merge(state, next));
  }
  return scanGitGlobals(words, index + 1, state);
};

const parseGit = (words: readonly WordInfo[], options: Readonly<ParseArgsOptionsConfig>) =>
  parseArgs({
    args: words.map((word) => word.text),
    options: options,
    strict: false,
    allowPositionals: true,
    tokens: true,
  });

const checkPushSpec = (word: WordInfo): GuardDecision => {
  const text = word.text;
  if ((text.startsWith("+") || text.startsWith(":")) && (text.length > 1 || word.isDynamic)) {
    return deny(PUSH_DENY);
  }
  const body = text.startsWith("+") ? text.slice(1) : text;
  const colon = body.indexOf(":");
  const target = (colon === -1 ? body : body.slice(colon + 1)).replace(/^refs\/heads\//u, "");
  if (PROTECTED.has(target)) {
    return deny(PUSH_DENY);
  }
  return word.isDynamic || text.includes("*")
    ? forceAsk("push 先ブランチが動的または曖昧です。")
    : ASK;
};

const readBranch = (directory: string): string => {
  const paths = (process.env["PATH"] ?? "").split(path.delimiter);
  const gitBinary = paths.map((entry) => path.join(entry, "git")).find((file) => existsSync(file));
  try {
    const argumentsList = ["-C", directory, "symbolic-ref", "--short", "HEAD"];
    return gitBinary
      ? execFileSync(gitBinary, argumentsList, {
          encoding: "utf8",
          stdio: ["ignore", "pipe", "ignore"],
        }).trim()
      : "";
  } catch {
    return "";
  }
};

const checkGitPush = (words: readonly WordInfo[], state: State): GuardDecision => {
  const { tokens } = parseGit(words, PUSH_OPTIONS);
  const flags = tokens.filter((token) => token.kind === "option").map((token) => token.name);
  const positionals = tokens.flatMap((token) => {
    const word = token.kind === "positional" ? words[token.index] : undefined;
    return word ? [word] : [];
  });
  const specs = flags.includes("repo") ? positionals : positionals.slice(1);
  const early = [
    flags.includes("no-verify") ? deny(HOOK_DENY) : ASK,
    flags.some((name) => DENY_PUSH.has(name)) ? deny(PUSH_DENY) : ASK,
    ...specs.map((word) => checkPushSpec(word)),
  ].reduce(higher, ASK);
  if (early.decision === "deny") {
    return early;
  }
  if (
    !state.directory ||
    !existsSync(state.directory) ||
    !statSync(state.directory).isDirectory()
  ) {
    return deny("作業ディレクトリを特定できません。");
  }
  if (state.changed) {
    return forceAsk("対象リポジトリまたは作業ディレクトリが変更されています。");
  }
  const branch = readBranch(state.directory);
  if (PROTECTED.has(branch)) {
    return deny(`保護ブランチ (${branch}) からの git push は禁止されています。`);
  }
  return flags.some((name) => ASK_PUSH.has(name)) || branch === ""
    ? forceAsk("確認が必要な git push オプションまたは現在ブランチ不明です。")
    : early;
};

const checkGit = (words: readonly WordInfo[], state: State): GuardDecision => {
  const [nextState, subcommand, rest] = scanGitGlobals(words, 0, { ...state, decision: ASK });
  if (nextState.decision.decision === "deny" || !subcommand) {
    return nextState.decision;
  }
  if (subcommand === "push") {
    return higher(nextState.decision, checkGitPush(rest, nextState));
  }
  const options = SUBCOMMAND_OPTIONS.get(subcommand) ?? {};
  const hasBypass = parseGit(rest, options).tokens.some(
    (token) => token.kind === "option" && token.name === "no-verify",
  );
  return hasBypass ? deny(HOOK_DENY) : nextState.decision;
};

const isShellOptionWithArg = (text: string): boolean =>
  text === "--init-file" || text === "--rc" + "file" || /^(?:-(?!-)|\+)[^oO]*[oO]$/u.test(text);

const scanShellArgs = (
  rest: readonly WordInfo[],
  index: number,
  hasCommandFlag: boolean,
): WordInfo | undefined => {
  const current = rest[index];
  if (!current) {
    return undefined;
  }
  const text = current.text;
  if (text === "--" || text === "-") {
    return hasCommandFlag ? rest[index + 1] : undefined;
  }
  if (!/^[-+]./su.test(text)) {
    return hasCommandFlag ? current : undefined;
  }
  const nextHasC = hasCommandFlag || /^-(?!-)[^oO]*c/u.test(text);
  const step = isShellOptionWithArg(text) ? 2 : 1;
  return scanShellArgs(rest, index + step, nextHasC);
};

const checkShellCall = (rest: readonly WordInfo[]): GuardDecision => {
  const script = scanShellArgs(rest, 0, false);
  const lower = script ? script.text.toLowerCase() : "";
  const needsAsk = Boolean(
    script && (script.isDynamic || lower.includes("git") || lower.includes("lefthook")),
  );
  return needsAsk ? forceAsk("シェル文字列実行内に Git 操作の恐れがあります。") : ASK;
};

const checkCall = (words: readonly WordInfo[], state: State): State => {
  const first = words[0];
  if (!first) {
    return state;
  }
  const name = path.basename(first.text);
  const rest = words.slice(1);
  if (name === "cd") {
    return merge(state, ASK, true);
  }
  if (SHELLS.has(name)) {
    return merge(state, checkShellCall(rest));
  }
  return name === "git" ? merge(state, checkGit(rest, state)) : state;
};

const walkNode = (state: State, node: unknown): State => {
  if (Array.isArray(node)) {
    return node.reduce<State>(walkNode, state);
  }
  if (!isRecord(node)) {
    return state;
  }
  if (node["type"] === "Assign") {
    return Object.values(node).reduce<State>(walkNode, checkAssign(node, state));
  }
  if (node["type"] === "CallExpr") {
    const next = walkNode(state, [node["assigns"], node["args"]]);
    const list = Array.isArray(node["args"]) ? node["args"] : [];
    return checkCall(
      list.map((word) => evalWord(word)),
      next,
    );
  }
  return Object.values(node).reduce<State>(walkNode, state);
};

const run = (): GuardDecision => {
  const raw = readFileSync(0, "utf8");
  const parsed: unknown = raw.trim() === "" ? undefined : JSON.parse(raw);
  const toolCall =
    isRecord(parsed) && isRecord(parsed["toolCall"]) ? parsed["toolCall"] : undefined;
  if (!toolCall) {
    return deny("入力 JSON を解析できません。");
  }
  if (
    typeof toolCall["name"] === "string" &&
    toolCall["name"].length > 0 &&
    toolCall["name"] !== "run_command"
  ) {
    return ASK;
  }
  const commandLine = isRecord(toolCall["args"]) ? toolCall["args"]["CommandLine"] : undefined;
  if (typeof commandLine !== "string" || commandLine.trim() === "") {
    return deny("CommandLine を解析できません。");
  }
  const paths = isRecord(parsed) ? parsed["workspacePaths"] : undefined;
  const firstWorkspace: unknown = Array.isArray(paths) ? paths[0] : undefined;
  const candidates: readonly unknown[] = [
    isRecord(parsed) ? parsed["cwd"] : undefined,
    firstWorkspace,
  ];
  const directory = candidates.find(
    (item): item is string => typeof item === "string" && item.length > 0,
  );
  return walkNode({ decision: ASK, changed: false, directory: directory }, parse(commandLine))
    .decision;
};

try {
  process.stdout.write(`${JSON.stringify(run())}\n`);
} catch {
  process.stdout.write(`${JSON.stringify(deny("コマンドの解析に失敗しました。"))}\n`);
}
