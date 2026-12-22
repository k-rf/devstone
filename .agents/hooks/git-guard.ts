import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { parseArgs, type ParseArgsOptionsConfig } from "node:util";

import {
  parse,
  type Assign,
  type Command,
  type IfClause,
  type Stmt,
  type Word,
  type WordPart,
} from "sh-syntax/sync";

type GuardDecision =
  | { readonly decision: "ask" }
  | { readonly decision: "force_ask"; readonly reason: string }
  | { readonly decision: "deny"; readonly reason: string };

interface WordInfo {
  readonly text: string;
  readonly isDynamic: boolean;
}

interface Outcome {
  readonly decision: GuardDecision;
  readonly changed: boolean;
}

interface State {
  readonly decision: GuardDecision;
  readonly changed: boolean;
  readonly directory: string | undefined;
  readonly depth: number;
}

const ASK: GuardDecision = { decision: "ask" };
const RANK = { ask: 0, force_ask: 1, deny: 2 } as const;
const PROTECTED: ReadonlySet<string> = new Set(["main", "master"]);
const SHELLS: ReadonlySet<string> = new Set(["sh", "bash", "zsh", "dash"]);
const HOOKS_PATH = "core.hooks" + "path";
const DYNAMIC_PLACEHOLDER = "\uFFFD";
const HOOK_DENY = "ローカルフックを回避する Git 操作は禁止されています。";
const PUSH_DENY = "破壊的な git push または保護ブランチへの push は禁止されています。";

const typedFlags = (names: readonly string[], type: "boolean" | "string"): ParseArgsOptionsConfig =>
  Object.fromEntries(names.map((name) => [name, { type: type }]));

const COMMON_OPTIONS: Readonly<ParseArgsOptionsConfig> = {
  "no-verify": { type: "boolean" },
  message: { type: "string", short: "m" },
  file: { type: "string", short: "F" },
};
const COMMIT_OPTIONS: Readonly<ParseArgsOptionsConfig> = {
  ...typedFlags(
    ["author", "date", "cleanup", "fixup", "squash", "trailer", "pathspec-from-file"],
    "string",
  ),
  "no-verify": { type: "boolean", short: "n" },
  message: { type: "string", short: "m" },
  file: { type: "string", short: "F" },
  "reuse-message": { type: "string", short: "C" },
  "reedit-message": { type: "string", short: "c" },
  template: { type: "string", short: "t" },
};
const PUSH_OPTIONS: Readonly<ParseArgsOptionsConfig> = {
  ...typedFlags(["repo", "receive-pack", "exec", "negotiation-tip", "upload-pack"], "string"),
  ...typedFlags(["no-verify", "mirror", "all", "branches", "force-if-includes"], "boolean"),
  force: { type: "boolean", short: "f" },
  delete: { type: "boolean", short: "d" },
  "push-option": { type: "string", short: "o" },
};
const READ_CONFIG_FLAGS: ReadonlySet<string> = new Set([
  "get",
  "get-all",
  "get-regexp",
  "get-urlmatch",
  "list",
  "l",
]);
const GLOBAL_VALUE_FLAGS: ReadonlySet<string> = new Set([
  "--work-tree",
  "--namespace",
  "--super-prefix",
  "--attr-source",
]);
const ENV_VALUE_FLAGS: ReadonlySet<string> = new Set(["-u", "--unset", "-S", "--split-string"]);

const deny = (reason: string): GuardDecision => ({ decision: "deny", reason: reason });
const forceAsk = (reason: string): GuardDecision => ({ decision: "force_ask", reason: reason });
const higher = (a: GuardDecision, b: GuardDecision): GuardDecision =>
  RANK[b.decision] > RANK[a.decision] ? b : a;
const update = (state: State, decision: GuardDecision, changed = false): State => ({
  decision: higher(state.decision, decision),
  changed: state.changed || changed,
  directory: state.directory,
  depth: state.depth,
});
const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && Boolean(value) && !Array.isArray(value);

const decodeAnsi = (value: string): string =>
  value.replaceAll(/\\(?:x([\da-fA-F]{2})|u([\da-fA-F]{4})|(.))/gu, (_all, hex, uni, char) => {
    if (typeof hex === "string") {
      return String.fromCodePoint(Number.parseInt(hex, 16));
    }
    if (typeof uni === "string") {
      return String.fromCodePoint(Number.parseInt(uni, 16));
    }
    return typeof char === "string" ? char : "";
  });

const evalParts = (parts: readonly WordPart[], quoted: boolean): WordInfo =>
  parts.reduce<WordInfo>(
    (accumulator, part) => {
      const next = evalPart(part, quoted);
      return {
        text: `${accumulator.text}${next.text}`,
        isDynamic: accumulator.isDynamic || next.isDynamic,
      };
    },
    { text: "", isDynamic: false },
  );

const evalPart = (part: WordPart, quoted: boolean): WordInfo => {
  if (part.type === "Lit") {
    return {
      text: part.value.replaceAll(quoted ? /\\(["\\$`])/gu : /\\(.)/gsu, "$1"),
      isDynamic: false,
    };
  }
  if (part.type === "SglQuoted") {
    return { text: part.dollar ? decodeAnsi(part.value) : part.value, isDynamic: false };
  }
  return part.type === "DblQuoted"
    ? evalParts(part.parts, true)
    : { text: DYNAMIC_PLACEHOLDER, isDynamic: true };
};

const evalWord = (word: Word): WordInfo => evalParts(word.parts, false);

const collectPartStatements = (part: WordPart): readonly Stmt[] => {
  if (part.type === "CmdSubst" || part.type === "ProcSubst") {
    return part.stmts;
  }
  if (part.type === "DblQuoted") {
    return part.parts.flatMap((child) => collectPartStatements(child));
  }
  if (part.type === "BraceExp") {
    return part.elems.flatMap((word) =>
      word.parts.flatMap((child) => collectPartStatements(child)),
    );
  }
  if (part.type === "ParamExp") {
    const words = [part.exp?.word, part.repl?.orig, part.repl?.with].flatMap((word) =>
      word ? [word] : [],
    );
    const nested = part.nestedParam ? collectPartStatements(part.nestedParam) : [];
    return [
      ...words.flatMap((word) => word.parts.flatMap((child) => collectPartStatements(child))),
      ...nested,
    ];
  }
  return [];
};

const checkAssign = (name: string, value: WordInfo | undefined, isNaked: boolean): Outcome => {
  if (isNaked) {
    return { decision: ASK, changed: false };
  }
  const key = name.toLowerCase();
  const text = value ? value.text.toLowerCase() : "";
  if (key === "lefthook") {
    const disabled =
      !value || (!value.isDynamic && (text === "" || text === "0" || text === "false"));
    return { decision: disabled ? deny(HOOK_DENY) : ASK, changed: false };
  }
  if (
    key === "lefthook_exclude" ||
    ((key === "git_config_parameters" || key.startsWith("git_config_key_")) &&
      text.includes(HOOKS_PATH))
  ) {
    return { decision: deny(HOOK_DENY), changed: false };
  }
  return { decision: ASK, changed: key === "git_dir" };
};

const isHooksPath = (text: string): boolean => {
  const lower = text.toLowerCase();
  return lower === HOOKS_PATH || lower.startsWith(`${HOOKS_PATH}=`);
};

interface GitScan {
  readonly decision: GuardDecision;
  readonly changed: boolean;
  readonly subcommand: string | undefined;
  readonly rest: readonly WordInfo[];
}

const scanGitGlobals = (
  words: readonly WordInfo[],
  index: number,
  decision: GuardDecision,
  changed: boolean,
): GitScan => {
  const current = words[index];
  if (!current || current.text === "--") {
    return { decision: decision, changed: changed, subcommand: undefined, rest: [] };
  }
  const text = current.text;
  if (!text.startsWith("-") || text === "-") {
    return { decision: decision, changed: changed, subcommand: text, rest: words.slice(index + 1) };
  }
  if (text === "-C" || text === "--git-dir") {
    return scanGitGlobals(words, index + 2, decision, true);
  }
  if (text.startsWith("-C") || text.startsWith("--git-dir=") || text.startsWith("--work-tree=")) {
    return scanGitGlobals(words, index + 1, decision, true);
  }
  if (text === "-c" || text === "--config-env") {
    const next = isHooksPath(words[index + 1]?.text ?? "")
      ? higher(decision, deny(HOOK_DENY))
      : decision;
    return scanGitGlobals(words, index + 2, next, changed);
  }
  if (text.startsWith("-c") || text.startsWith("--config-env=")) {
    const raw = text.startsWith("-c") ? text.slice(2) : text.slice("--config-env=".length);
    return scanGitGlobals(
      words,
      index + 1,
      isHooksPath(raw) ? higher(decision, deny(HOOK_DENY)) : decision,
      changed,
    );
  }
  return scanGitGlobals(
    words,
    index + (GLOBAL_VALUE_FLAGS.has(text) ? 2 : 1),
    decision,
    changed || text === "--work-tree",
  );
};

const parseGit = (words: readonly WordInfo[], options: Readonly<ParseArgsOptionsConfig>) =>
  parseArgs({
    args: words.map((word) => word.text),
    options: options,
    strict: false,
    allowPositionals: true,
    tokens: true,
  });

const checkGitConfig = (words: readonly WordInfo[]): GuardDecision => {
  const parsed = parseGit(words, COMMON_OPTIONS);
  const flags = parsed.tokens.filter((token) => token.kind === "option").map((token) => token.name);
  const first = parsed.positionals[0];
  const readOnly =
    first === "get" ||
    first === "list" ||
    flags.some((name) => READ_CONFIG_FLAGS.has(name)) ||
    ((flags.includes("show-origin") || flags.includes("show-scope")) &&
      parsed.positionals.length <= 1);
  if (readOnly) {
    return ASK;
  }
  return parsed.positionals.some((value) => value.toLowerCase() === HOOKS_PATH)
    ? deny(HOOK_DENY)
    : ASK;
};

const checkPushSpec = (word: WordInfo): GuardDecision => {
  const text = word.text;
  if ((text.startsWith("+") || text.startsWith(":")) && (text.length > 1 || word.isDynamic)) {
    return deny(PUSH_DENY);
  }
  const stripped = text.startsWith("+") ? text.slice(1) : text;
  const colonIndex = stripped.indexOf(":");
  const target = (colonIndex === -1 ? stripped : stripped.slice(colonIndex + 1)).replace(
    /^refs\/heads\//u,
    "",
  );
  if (PROTECTED.has(target)) {
    return deny(PUSH_DENY);
  }
  return word.isDynamic || text.includes("*")
    ? forceAsk("push 先ブランチを静的に特定できないため git push の確認が必要です。")
    : ASK;
};

const readBranch = (directory: string): string => {
  const gitBinary = (process.env["PATH"] ?? "")
    .split(path.delimiter)
    .map((entry) => path.join(entry, "git"))
    .find((candidate) => existsSync(candidate));
  if (!gitBinary) {
    return "";
  }
  try {
    return execFileSync(gitBinary, ["-C", directory, "symbolic-ref", "--short", "HEAD"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
};

const checkGitPush = (
  words: readonly WordInfo[],
  changed: boolean,
  directory: string | undefined,
): GuardDecision => {
  const parsed = parseGit(words, PUSH_OPTIONS);
  const flags = parsed.tokens.filter((token) => token.kind === "option").map((token) => token.name);
  if (flags.includes("no-verify")) {
    return deny(HOOK_DENY);
  }
  if (flags.some((name) => name === "force" || name === "delete" || name === "mirror")) {
    return deny(PUSH_DENY);
  }
  const positionals = parsed.tokens
    .filter((token) => token.kind === "positional")
    .flatMap((token) => (words[token.index] ? [words[token.index]] : []))
    .filter((word): word is WordInfo => word !== undefined);
  const specs = flags.includes("repo") ? positionals : positionals.slice(1);
  const specDecision = specs.reduce<GuardDecision>(
    (accumulator, word) => higher(accumulator, checkPushSpec(word)),
    ASK,
  );
  if (specDecision.decision === "deny") {
    return specDecision;
  }
  if (!directory) {
    return deny("作業ディレクトリを特定できないため安全側でブロックしました。");
  }
  if (!existsSync(directory) || !statSync(directory).isDirectory()) {
    return deny("指定された作業ディレクトリが存在しないため安全側でブロックしました。");
  }
  if (changed) {
    return forceAsk(
      "対象リポジトリまたは作業ディレクトリが変更されているため git push の確認が必要です。",
    );
  }
  const branch = readBranch(directory);
  if (PROTECTED.has(branch)) {
    return deny(`保護ブランチ (${branch}) からの git push は禁止されています。`);
  }
  if (
    flags.some(
      (name) =>
        name === "force-with-lease" ||
        name === "force-if-includes" ||
        name === "all" ||
        name === "branches",
    )
  ) {
    return forceAsk("確認が必要な git push オプションが含まれています。");
  }
  return branch === ""
    ? forceAsk("現在ブランチを特定できないため git push の確認が必要です。")
    : specDecision;
};

const checkGit = (
  words: readonly WordInfo[],
  changed: boolean,
  directory: string | undefined,
): GuardDecision => {
  const scanned = scanGitGlobals(words, 0, ASK, changed);
  if (scanned.decision.decision === "deny" || !scanned.subcommand) {
    return scanned.decision;
  }
  if (scanned.subcommand === "push") {
    return higher(scanned.decision, checkGitPush(scanned.rest, scanned.changed, directory));
  }
  if (scanned.subcommand === "config") {
    return higher(scanned.decision, checkGitConfig(scanned.rest));
  }
  const options =
    scanned.subcommand === "commit" || scanned.subcommand === "am"
      ? COMMIT_OPTIONS
      : COMMON_OPTIONS;
  const bypass = parseGit(scanned.rest, options).tokens.some(
    (token) => token.kind === "option" && token.name === "no-verify",
  );
  return bypass ? deny(HOOK_DENY) : scanned.decision;
};

const scanEnv = (
  words: readonly WordInfo[],
  index: number,
  decision: GuardDecision,
  changed: boolean,
): { readonly decision: GuardDecision; readonly changed: boolean; readonly next: number } => {
  const current = words[index];
  if (!current) {
    return { decision: decision, changed: changed, next: index };
  }
  const text = current.text;
  if (text === "--") {
    return { decision: decision, changed: changed, next: index + 1 };
  }
  if (text === "-C" || text === "--chdir") {
    return scanEnv(words, index + 2, decision, true);
  }
  if (text.startsWith("-C") || text.startsWith("--chdir=")) {
    return scanEnv(words, index + 1, decision, true);
  }
  if (ENV_VALUE_FLAGS.has(text)) {
    return scanEnv(words, index + 2, decision, changed);
  }
  if (text.startsWith("-")) {
    return scanEnv(words, index + 1, decision, changed);
  }
  const match = /^([A-Za-z_]\w*)=(.*)$/su.exec(text);
  if (match?.[1] !== undefined && match[2] !== undefined) {
    const assigned = checkAssign(match[1], { text: match[2], isDynamic: current.isDynamic }, false);
    return scanEnv(
      words,
      index + 1,
      higher(decision, assigned.decision),
      changed || assigned.changed,
    );
  }
  return { decision: decision, changed: changed, next: index };
};

const findShellScript = (words: readonly WordInfo[], index: number): WordInfo | undefined => {
  const current = words[index];
  if (!current || current.text === "--" || !current.text.startsWith("-")) {
    return undefined;
  }
  return !current.text.startsWith("--") && current.text.includes("c")
    ? words[index + 1]
    : findShellScript(words, index + 1);
};

const unwrapPrefix = (name: string, words: readonly WordInfo[], index: number): number => {
  const current = words[index];
  if (!current) {
    return index;
  }
  if (current.text === "--") {
    return index + 1;
  }
  if (name === "command" && (current.text === "-v" || current.text === "-V")) {
    return -1;
  }
  if (name === "exec" && current.text === "-a") {
    return unwrapPrefix(name, words, index + 2);
  }
  return current.text.startsWith("-") ? unwrapPrefix(name, words, index + 1) : index;
};

const checkShell = (words: readonly WordInfo[], state: State): GuardDecision => {
  const script = findShellScript(words, 0);
  if (!script) {
    return ASK;
  }
  if (!script.isDynamic && state.depth < 5) {
    return walkStatements(parse(script.text).stmts, {
      decision: ASK,
      changed: state.changed,
      directory: state.directory,
      depth: state.depth + 1,
    }).decision;
  }
  const stripped = script.text.replaceAll(DYNAMIC_PLACEHOLDER, "").toLowerCase();
  const suspicious =
    stripped.trim() === "" || stripped.includes("git") || stripped.includes("lefthook");
  return suspicious
    ? forceAsk("動的なシェルスクリプト引数を解析できないため確認が必要です。")
    : ASK;
};

const checkCall = (words: readonly WordInfo[], state: State): Outcome => {
  const first = words[0];
  if (!first) {
    return { decision: ASK, changed: false };
  }
  const name = path.basename(first.text);
  const rest = words.slice(1);
  if (name === "cd" || name === "pushd") {
    return { decision: ASK, changed: true };
  }
  if (name === "env") {
    const scanned = scanEnv(rest, 0, ASK, state.changed);
    const inner = checkCall(rest.slice(scanned.next), { ...state, changed: scanned.changed });
    return { decision: higher(scanned.decision, inner.decision), changed: false };
  }
  if (name === "command" || name === "exec") {
    const nextIndex = unwrapPrefix(name, rest, 0);
    return nextIndex === -1
      ? { decision: ASK, changed: false }
      : checkCall(rest.slice(nextIndex), state);
  }
  if (SHELLS.has(name)) {
    return { decision: checkShell(rest, state), changed: false };
  }
  return name === "git"
    ? { decision: checkGit(rest, state.changed, state.directory), changed: false }
    : { decision: ASK, changed: false };
};

const walkEmbedded = (words: readonly Word[], state: State): GuardDecision =>
  walkStatements(
    words.flatMap((word) => word.parts.flatMap((part) => collectPartStatements(part))),
    { decision: ASK, changed: state.changed, directory: state.directory, depth: state.depth },
  ).decision;

const walkAssigns = (assigns: readonly Assign[], state: State): Outcome =>
  assigns.reduce<Outcome>(
    (accumulator, assign) => {
      const words = [
        assign.value,
        ...(assign.array ? assign.array.elems.map((element) => element.value) : []),
      ].flatMap((word) => (word ? [word] : []));
      const value = assign.value ? evalWord(assign.value) : undefined;
      const evaluated = assign.name
        ? checkAssign(assign.name.value, value, assign.naked)
        : { decision: ASK, changed: false };
      const decision = higher(walkEmbedded(words, state), evaluated.decision);
      return {
        decision: higher(accumulator.decision, decision),
        changed: accumulator.changed || evaluated.changed,
      };
    },
    { decision: ASK, changed: false },
  );

const flattenIf = (clause: IfClause): readonly Stmt[] => [
  ...clause.cond,
  ...clause.then,
  ...(clause.else ? flattenIf(clause.else) : []),
];

const compoundStatements = (command: Command): readonly Stmt[] => {
  if (command.type === "IfClause") {
    return flattenIf(command);
  }
  if (command.type === "WhileClause") {
    return [...command.cond, ...command.do];
  }
  if (command.type === "TryClause") {
    return [...(command.try?.stmts ?? []), ...(command.always?.stmts ?? [])];
  }
  if (command.type === "RepeatClause") {
    return command.do;
  }
  if (command.type === "TimeClause" || command.type === "CoprocClause") {
    return command.stmt ? [command.stmt] : [];
  }
  return command.type === "FuncDecl" && command.body ? [command.body] : [];
};

const compoundParts = (
  command: Command,
): { readonly words: readonly Word[]; readonly statements: readonly Stmt[] } => {
  if (command.type === "ForClause") {
    return {
      words: command.loop?.type === "WordIter" ? command.loop.items : [],
      statements: command.do,
    };
  }
  if (command.type === "CaseClause") {
    return {
      words: [
        ...(command.word ? [command.word] : []),
        ...command.items.flatMap((item) => item.patterns),
      ],
      statements: command.items.flatMap((item) => item.stmts),
    };
  }
  return { words: [], statements: compoundStatements(command) };
};

const walkCommand = (command: Command, state: State): State => {
  if (command.type === "CallExpr") {
    const assigned = walkAssigns(command.assigns, state);
    const base = higher(assigned.decision, walkEmbedded(command.args, state));
    if (command.args.length === 0) {
      return update(state, base, assigned.changed);
    }
    const callState = { ...state, changed: state.changed || assigned.changed };
    const result = checkCall(
      command.args.map((word) => evalWord(word)),
      callState,
    );
    return update(state, higher(base, result.decision), result.changed);
  }
  if (command.type === "DeclClause") {
    const assigned = walkAssigns([...command.assigns, ...command.args], state);
    return update(state, assigned.decision, assigned.changed);
  }
  if (command.type === "BinaryCmd") {
    const afterLeft = command.x ? walkStatement(command.x, state) : state;
    return command.y ? walkStatement(command.y, afterLeft) : afterLeft;
  }
  if (command.type === "Subshell") {
    return update(state, walkStatements(command.stmts, state).decision, false);
  }
  if (command.type === "Block") {
    return walkStatements(command.stmts, state);
  }
  const parts = compoundParts(command);
  return walkStatements(parts.statements, update(state, walkEmbedded(parts.words, state), false));
};

const walkStatement = (statement: Stmt, state: State): State => {
  const redirectWords = statement.redirs.flatMap((redirect) =>
    [redirect.word, redirect.hdoc].flatMap((word) => (word ? [word] : [])),
  );
  const next = update(state, walkEmbedded(redirectWords, state), false);
  return statement.cmd ? walkCommand(statement.cmd, next) : next;
};

const walkStatements = (statements: readonly Stmt[], initial: State): State =>
  statements.reduce<State>(
    (accumulator, statement) => walkStatement(statement, accumulator),
    initial,
  );

const extractDirectory = (payload: Readonly<Record<string, unknown>>): string | undefined => {
  if (typeof payload["cwd"] === "string" && payload["cwd"].length > 0) {
    return payload["cwd"];
  }
  const paths = payload["workspacePaths"];
  return Array.isArray(paths) && typeof paths[0] === "string" && paths[0].length > 0
    ? paths[0]
    : undefined;
};

const run = (): GuardDecision => {
  const raw = readFileSync(0, "utf8");
  if (raw.trim() === "") {
    return deny("標準入力が空のため安全側でブロックしました。");
  }
  const parsed: unknown = JSON.parse(raw);
  if (!isRecord(parsed) || !isRecord(parsed["toolCall"])) {
    return deny("入力 JSON に toolCall が含まれないため安全側でブロックしました。");
  }
  const toolCall = parsed["toolCall"];
  if (typeof toolCall["name"] === "string" && toolCall["name"] !== "run_command") {
    return ASK;
  }
  const toolArguments = toolCall["args"];
  if (
    !isRecord(toolArguments) ||
    typeof toolArguments["CommandLine"] !== "string" ||
    toolArguments["CommandLine"].trim() === ""
  ) {
    return deny("CommandLine を解析できないため安全側でブロックしました。");
  }
  return walkStatements(parse(toolArguments["CommandLine"]).stmts, {
    decision: ASK,
    changed: false,
    directory: extractDirectory(parsed),
    depth: 0,
  }).decision;
};

try {
  process.stdout.write(`${JSON.stringify(run())}\n`);
} catch {
  process.stdout.write(
    `${JSON.stringify(deny("コマンドの解析に失敗したため安全側でブロックしました。"))}\n`,
  );
}
