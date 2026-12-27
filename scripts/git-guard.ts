import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

interface Decision {
  readonly decision: "ask" | "force_ask" | "deny";
  readonly reason?: string;
}

const ASK: Decision = { decision: "ask" };
const deny = (reason: string): Decision => ({ decision: "deny", reason: reason });

const HOOK_DENY = "フック回避の Git 操作は禁止されています。";
const PUSH_DENY = "破壊的な git push は禁止されています。";
const PUSH_ASK = "確認が必要な git push オプションが含まれています。";

const HOOKS_PATH_KEY = "core.hooksPath".toLowerCase();
const OPTIONS_WITH_VALUE = new Set(["-C", "-c"]);
const CONFIG_READ_FLAGS = new Set(["--get", "--get-all", "--list", "-l", "--unset"]);
const HOOK_SUBCOMMANDS = new Set(["commit", "merge", "cherry-pick", "rebase", "revert", "push"]);
const DENY_PUSH_FLAGS = new Set(["--force", "-f", "--delete", "-d", "--mirror"]);
const ASK_PUSH_FLAGS = new Set(["--force-with-lease", "--force-if-includes"]);

const stripTextLiterals = (command: string): string =>
  command
    .replaceAll(/<<-?[ \t]*['"]?(\w+)['"]?[ \t]*\n[\s\S]*?\n[ \t]*\1$/gmu, "")
    .replaceAll(/'[^']*'/gu, "''")
    .replaceAll(/"(?:\\.|[^"\\])*"/gu, '""');

const splitCommands = (command: string): readonly (readonly string[])[] =>
  stripTextLiterals(command)
    .split(/(?:\r?\n|&&|\|\||[;|])/u)
    .map((segment) => segment.trim().split(/\s+/u).filter(Boolean))
    .filter((tokens) => tokens.length > 0);

const extractGitTokens = (tokens: readonly string[]): readonly string[] | undefined => {
  const commandIndex = tokens.findIndex((token) => !/^[A-Za-z_]\w*=/u.test(token));
  return commandIndex !== -1 && tokens[commandIndex] === "git"
    ? tokens.slice(commandIndex + 1)
    : undefined;
};

const findSubcommandIndex = (gitTokens: readonly string[], index = 0): number => {
  const token = gitTokens[index];
  if (token === undefined) {
    return -1;
  }
  if (OPTIONS_WITH_VALUE.has(token)) {
    return findSubcommandIndex(gitTokens, index + 2);
  }
  if (token.startsWith("-")) {
    return findSubcommandIndex(gitTokens, index + 1);
  }
  return index;
};

const isHooksPathOverride = (
  gitTokens: readonly string[],
  subcommand: string | undefined,
  subcommandTokens: readonly string[],
): boolean => {
  const overridesViaFlag = gitTokens.some(
    (token, index) =>
      token === "-c" && (gitTokens[index + 1]?.toLowerCase().startsWith(HOOKS_PATH_KEY) ?? false),
  );
  if (overridesViaFlag) {
    return true;
  }
  if (subcommand !== "config" || subcommandTokens.some((token) => CONFIG_READ_FLAGS.has(token))) {
    return false;
  }
  const keyIndex = subcommandTokens.findIndex((token) => token.toLowerCase() === HOOKS_PATH_KEY);
  return keyIndex !== -1 && keyIndex + 1 < subcommandTokens.length;
};

const checkCommand = (tokens: readonly string[]): Decision => {
  if (tokens.some((token) => /^LEFTHOOK(?:_EXCLUDE)?=/iu.test(token))) {
    return deny(HOOK_DENY);
  }
  const gitTokens = extractGitTokens(tokens);
  if (gitTokens === undefined) {
    return ASK;
  }
  const subcommandIndex = findSubcommandIndex(gitTokens);
  const subcommand = subcommandIndex === -1 ? undefined : gitTokens[subcommandIndex];
  const subcommandTokens = subcommandIndex === -1 ? [] : gitTokens.slice(subcommandIndex + 1);

  if (isHooksPathOverride(gitTokens, subcommand, subcommandTokens)) {
    return deny(HOOK_DENY);
  }
  if (
    subcommand !== undefined &&
    HOOK_SUBCOMMANDS.has(subcommand) &&
    subcommandTokens.includes("--no-verify")
  ) {
    return deny(HOOK_DENY);
  }
  if (subcommand === "commit" && subcommandTokens.includes("-n")) {
    return deny(HOOK_DENY);
  }
  if (subcommand === "push") {
    if (subcommandTokens.some((token) => DENY_PUSH_FLAGS.has(token))) {
      return deny(PUSH_DENY);
    }
    if (subcommandTokens.some((token) => ASK_PUSH_FLAGS.has(token.split("=")[0] ?? ""))) {
      return { decision: "force_ask", reason: PUSH_ASK };
    }
  }
  return ASK;
};

export const evaluateCommand = (command: string): Decision => {
  const decisions = splitCommands(command).map(checkCommand);
  return (
    decisions.find((item) => item.decision === "deny") ??
    decisions.find((item) => item.decision === "force_ask") ??
    ASK
  );
};

const isObject = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && Boolean(value) && !Array.isArray(value);

const run = (): Decision => {
  const input: unknown = JSON.parse(readFileSync(0, "utf8"));
  if (!isObject(input) || !isObject(input["toolCall"])) {
    return deny("入力 JSON を解析できません。");
  }
  const call = input["toolCall"];
  if (typeof call["name"] === "string" && call["name"] !== "" && call["name"] !== "run_command") {
    return ASK;
  }
  const command = isObject(call["args"]) ? call["args"]["CommandLine"] : undefined;
  return typeof command === "string" && command.trim() !== ""
    ? evaluateCommand(command)
    : deny("CommandLine を解析できません。");
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.stdout.write(`${JSON.stringify(run())}\n`);
  } catch {
    process.stdout.write(`${JSON.stringify(deny("コマンドの解析に失敗しました。"))}\n`);
  }
}
