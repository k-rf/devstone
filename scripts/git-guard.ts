import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, type ParseArgsOptionsConfig } from "node:util";

interface Decision {
  readonly decision: "ask" | "force_ask" | "deny";
  readonly reason?: string;
}
interface State {
  readonly decision: Decision;
  readonly changed: boolean;
}
interface TokenPart {
  readonly text: string;
  readonly raw: string;
  readonly end: number;
}
type Tokens = readonly string[];
type BranchResolver = (directory?: string) => string;

const ASK: Decision = { decision: "ask" };
const RANK = { ask: 0, force_ask: 1, deny: 2 } as const;
const PROTECTED = new Set(["main", "master"]);
const HOOK_COMMANDS = new Set(["commit", "merge", "am", "cherry-pick", "rebase", "revert"]);
const CONFIG_READ_FLAGS = new Set(["get", "get-all", "get-regexp", "list", "unset", "unset-all"]);
const HOOKS_PATH = "core.hooksPath".toLowerCase();
const HOOK_DENY = "フック回避の Git 操作は禁止されています。";
const PUSH_DENY = "破壊的または保護ブランチへの git push は禁止されています。";
const PUSH_ASK = "確認が必要な git push オプションまたは送信先ブランチ不明です。";
const PIECE_PATTERN = /'[^']*'|"(\\.|[^"\\])*"|\\.|[&|;\n]+|[^\s"'&|;\\]+/gu;
const REDIRECT_PATTERN = /^(?:\d*>&[\d-]+|(?:\d*|&)>>?\S*)$/u;
const flag = (key: string, type: "boolean" | "string" = "string") => ({ type: type, short: key });
const MESSAGE: Readonly<ParseArgsOptionsConfig> = { message: flag("m"), file: flag("F") };
const PUSH_OPTIONS: Readonly<ParseArgsOptionsConfig> = {
  force: flag("f", "boolean"),
  delete: flag("d", "boolean"),
  "push-option": flag("o"),
  repo: { type: "string" },
};
const OPTIONS = new Map<string, Readonly<ParseArgsOptionsConfig>>([
  ["commit", { ...MESSAGE, "no-verify": flag("n", "boolean") }],
  ["am", { "no-verify": flag("n", "boolean") }],
  ["merge", MESSAGE],
]);

const deny = (reason: string): Decision => ({ decision: "deny", reason: reason });
const forceAsk = (reason: string): Decision => ({ decision: "force_ask", reason: reason });
const merge = (state: State, decision: Decision, changed = false): State => ({
  decision: RANK[decision.decision] > RANK[state.decision.decision] ? decision : state.decision,
  changed: state.changed || changed,
});
const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && Boolean(value) && !Array.isArray(value);
const parseGit = (tokens: Tokens, options: Readonly<ParseArgsOptionsConfig>) =>
  parseArgs({ args: [...tokens], options: options, strict: false, allowPositionals: true });

const unquotePiece = (piece: string): string => {
  if (piece.startsWith("'")) {
    return piece.slice(1, -1);
  }
  if (piece.startsWith('"')) {
    return piece.slice(1, -1).replaceAll(/\\(["\\$`])/gu, "$1");
  }
  return piece.startsWith("\\") ? piece.slice(1) : piece;
};

const findHereMarker = (line: string): string | undefined => {
  const unquoted = line.replaceAll(/'[^']*'|"(?:\\.|[^"\\])*"/gu, (match, offset: number) =>
    /(?<!<)<<-?\s*$/u.test(line.slice(0, offset)) ? match : "",
  );
  const marker = /(?<!<)<<(?!<)-?\s*([^\s;&|()<>]+)/u.exec(unquoted)?.[1];
  return marker ? marker.replaceAll(/['"\\]/gu, "") || undefined : undefined;
};

const splitCommands = (text: string): readonly Tokens[] => {
  const body = text
    .split("\n")
    .reduce<readonly [string, string | undefined]>(
      ([output, end], line) =>
        end === undefined
          ? [`${output}\n${line}`, findHereMarker(line)]
          : [output, line.trim() === end ? undefined : end],
      ["", undefined],
    )[0];
  return [...body.matchAll(PIECE_PATTERN)]
    .reduce<readonly (readonly TokenPart[])[]>(
      (segments, match) => {
        const piece = match[0];
        const index = match.index;
        const end = index + piece.length;
        const isRedirectAmp = piece === "&" && (body[index - 1] === ">" || body[end] === ">");
        if (/^[&|;\n]+$/u.test(piece) && !isRedirectAmp) {
          return [...segments, []];
        }
        const segment = segments.at(-1) ?? [];
        const previous = segment.at(-1);
        const value = unquotePiece(piece);
        const nextSegment =
          previous?.end === index
            ? [
                ...segment.slice(0, -1),
                { text: previous.text + value, raw: previous.raw + piece, end: end },
              ]
            : [...segment, { text: value, raw: piece, end: end }];
        return [...segments.slice(0, -1), nextSegment];
      },
      [[]],
    )
    .map((segment) =>
      segment.filter((token) => !REDIRECT_PATTERN.test(token.raw)).map((token) => token.text),
    )
    .filter((segment) => segment.length > 0);
};

const checkAssignments = (tokens: Tokens, state: State): State =>
  tokens.reduce<State>((current, token) => {
    const equals = token.indexOf("=");
    if (equals === -1) {
      return current;
    }
    const key = token.slice(0, equals).toLowerCase();
    const value = token.slice(equals + 1).toLowerCase();
    const bypass =
      (key === "lefthook" && ["", "0", "false"].includes(value)) ||
      (key === "lefthook_exclude" && value !== "");
    return merge(current, bypass ? deny(HOOK_DENY) : ASK, key === "git_dir");
  }, state);

const splitGit = (tokens: Tokens, index = 0): readonly [Tokens, string | undefined, Tokens] => {
  const token = tokens[index];
  if (!token || token === "--" || !token.startsWith("-") || token === "-") {
    return [tokens.slice(0, index), token === "--" ? undefined : token, tokens.slice(index + 1)];
  }
  const step = ["-C", "-c", "--git-dir", "--work-tree"].includes(token) ? 2 : 1;
  return splitGit(tokens, index + step);
};

const readBranch: BranchResolver = (directory) => {
  const git = (process.env["PATH"] ?? "")
    .split(path.delimiter)
    .map((entry) => path.join(entry, "git"))
    .find((file) => existsSync(file));
  try {
    return directory && git && statSync(directory).isDirectory()
      ? execFileSync(git, ["-C", directory, "symbolic-ref", "--short", "HEAD"], {
          encoding: "utf8",
          stdio: ["ignore", "pipe", "ignore"],
        }).trim()
      : "";
  } catch {
    return "";
  }
};

const checkPush = (
  tokens: Tokens,
  changed: boolean,
  directory: string | undefined,
  resolveBranch: BranchResolver,
): Decision => {
  const { values, positionals } = parseGit(tokens, PUSH_OPTIONS);
  const flags = Object.keys(values);
  const specs = "repo" in values ? positionals : positionals.slice(1);
  if (flags.includes("no-verify")) {
    return deny(HOOK_DENY);
  }
  const badSpec = specs.some(
    (spec) =>
      ((spec.startsWith("+") || spec.startsWith(":")) && spec.length > 1) ||
      PROTECTED.has(spec.slice(spec.indexOf(":") + 1).replace(/^refs\/heads\//u, "")),
  );
  if (flags.some((name) => ["force", "delete", "mirror"].includes(name)) || badSpec) {
    return deny(PUSH_DENY);
  }
  const needsAsk = flags.some((name) =>
    ["force-with-lease", "force-if-includes", "all", "branches"].includes(name),
  );
  if (flags.includes("tags") && specs.length === 0) {
    return needsAsk ? forceAsk(PUSH_ASK) : ASK;
  }
  const branch = changed ? "" : resolveBranch(directory);
  if (PROTECTED.has(branch)) {
    return deny(`保護ブランチ (${branch}) からの git push は禁止されています。`);
  }
  return needsAsk || branch === "" ? forceAsk(PUSH_ASK) : ASK;
};

const checkConfig = (tokens: Tokens): Decision => {
  const { values, positionals } = parseGit(tokens, { list: flag("l", "boolean"), file: flag("f") });
  if (Object.keys(values).some((name) => CONFIG_READ_FLAGS.has(name))) {
    return ASK;
  }
  const [key, value] = positionals[0] === "set" ? positionals.slice(1) : positionals;
  return key?.toLowerCase() === HOOKS_PATH && value !== undefined ? deny(HOOK_DENY) : ASK;
};

const checkGit = (
  tokens: Tokens,
  changed: boolean,
  directory: string | undefined,
  resolveBranch: BranchResolver,
): Decision => {
  const [globals, subcommand, rest] = splitGit(tokens);
  if (
    globals.some(
      (token) => token.toLowerCase().replace(/^-c/u, "").split("=")[0]?.trim() === HOOKS_PATH,
    )
  ) {
    return deny(HOOK_DENY);
  }
  if (!subcommand) {
    return ASK;
  }
  const moved = changed || globals.some((token) => /^-(?:C|-git-dir|-work-tree)/u.test(token));
  if (subcommand === "push") {
    return checkPush(rest, moved, directory, resolveBranch);
  }
  if (subcommand === "config") {
    return checkConfig(rest);
  }
  if (!HOOK_COMMANDS.has(subcommand)) {
    return ASK;
  }
  return "no-verify" in parseGit(rest, OPTIONS.get(subcommand) ?? {}).values
    ? deny(HOOK_DENY)
    : ASK;
};

export const evaluateCommand = (
  rawInput: string,
  resolveBranch: BranchResolver = readBranch,
): Decision => {
  try {
    const input: unknown = JSON.parse(rawInput);
    if (!isRecord(input) || !isRecord(input["toolCall"])) {
      return deny("入力 JSON を解析できません。");
    }
    const call = input["toolCall"];
    if (typeof call["name"] === "string" && call["name"] !== "" && call["name"] !== "run_command") {
      return ASK;
    }
    const commandLine = isRecord(call["args"]) ? call["args"]["CommandLine"] : undefined;
    if (typeof commandLine !== "string" || commandLine.trim() === "") {
      return deny("CommandLine を解析できません。");
    }
    const paths = Array.isArray(input["workspacePaths"]) ? input["workspacePaths"] : [];
    const directory = [input["cwd"], paths[0]].find(
      (item): item is string => typeof item === "string" && item.length > 0,
    );
    return splitCommands(commandLine).reduce<State>(
      (state, segment) => {
        if (segment[0] === "export") {
          return checkAssignments(segment.slice(1), state);
        }
        const index = segment.findIndex((token) => !/^[A-Za-z_]\w*=/u.test(token));
        const assigned = checkAssignments(index === -1 ? segment : segment.slice(0, index), state);
        const command = index === -1 ? "" : path.basename(segment[index] ?? "");
        if (command === "cd") {
          return merge(assigned, ASK, true);
        }
        return command === "git"
          ? merge(
              assigned,
              checkGit(segment.slice(index + 1), assigned.changed, directory, resolveBranch),
            )
          : assigned;
      },
      { decision: ASK, changed: false },
    ).decision;
  } catch {
    return deny("コマンドの解析に失敗しました。");
  }
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.stdout.write(`${JSON.stringify(evaluateCommand(readFileSync(0, "utf8")))}\n`);
  } catch {
    process.stdout.write(`${JSON.stringify(deny("コマンドの解析に失敗しました。"))}\n`);
  }
}
