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
const PUSH_DENY = "破壊的または保護ブランチへの git push は禁止されています。";

const DENY_RULES: readonly (readonly [RegExp, string])[] = [
  [/(?:^|[\s;&|])LEFTHOOK=(?:0|false|""|''|(?=$|[\s;&|]))/iu, HOOK_DENY],
  [/(?:^|[\s;&|])LEFTHOOK_EXCLUDE=(?!""|'')[^\s;&|]+/iu, HOOK_DENY],
  [/\bgit\b[^;&|\n]*\s-c[\s'"]*core\.hooksPath\b/iu, HOOK_DENY],
  [
    /\bgit\b[^;&|\n]*\bconfig\b(?![^;&|\n]*(?:--get|--list|\s-l\b|--unset))[^;&|\n]*\bcore\.hooksPath\s+\S/iu,
    HOOK_DENY,
  ],
  [
    /\bgit\b[^;&|\n]*\b(?:commit|merge|am|cherry-pick|rebase|revert|push)\b[^;&|\n]*--no-verify\b/u,
    HOOK_DENY,
  ],
  [/\bgit\b[^;&|\n]*\b(?:commit|am)\b[^;&|\n]*\s-[a-lo-zA-Z]*n[a-zA-Z]*\b/u, HOOK_DENY],
  [
    /\bgit\b[^;&|\n]*\bpush\b[^;&|\n]*\s(?:--force(?![-\w])|--delete\b|--mirror\b|-[a-ceg-zA-Z]*[fd][a-zA-Z]*\b)/u,
    PUSH_DENY,
  ],
  [/\bgit\b[^;&|\n]*\bpush\b[^;&|\n]*\s[+:][^\s;&|'"]+/u, PUSH_DENY],
  [
    /\bgit\b[^;&|\n]*\bpush\b[^;&|\n]*(?:\s|:)(?:refs\/heads\/)?(?:main|master)(?=$|[\s;&|])/u,
    PUSH_DENY,
  ],
];

const FORCE_ASK_RULES: readonly (readonly [RegExp, string])[] = [
  [
    /\bgit\b[^;&|\n]*\bpush\b[^;&|\n]*\s--(?:force-with-lease|force-if-includes|all|branches)(?=$|[\s=;&|])/u,
    "確認が必要な git push オプションが含まれています。",
  ],
];

const isObject = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && Boolean(value) && !Array.isArray(value);

const sanitize = (command: string): string =>
  command
    .replaceAll(/\d?>&\d+/gu, "")
    .replaceAll(/(-[a-zA-Z]*m|--message|--body|--title|--grep)[\s=]*'[^']*'/gu, "$1")
    .replaceAll(/(-[a-zA-Z]*m|--message|--body|--title|--grep)[\s=]*"(?:\\.|[^"\\])*"/gu, "$1")
    .split("\n")
    .reduce<readonly [string, string | undefined]>(
      ([output, end], line) => {
        if (end !== undefined) {
          return [output, line.trim() === end ? undefined : end];
        }
        const marker =
          /(?<!<)<<(?!<)-?\s*([^\s;&|()<>]+)/u.exec(line)?.[1]?.replaceAll(/['"\\]/gu, "") ?? "";
        return [`${output}\n${line}`, marker === "" ? undefined : marker];
      },
      ["", undefined],
    )[0];

export const evaluateCommand = (command: string): Decision => {
  const cleaned = sanitize(command);
  const denied = DENY_RULES.find(([pattern]) => pattern.test(cleaned));
  if (denied) {
    return deny(denied[1]);
  }
  const ask = FORCE_ASK_RULES.find(([pattern]) => pattern.test(cleaned));
  return ask ? { decision: "force_ask", reason: ask[1] } : ASK;
};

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
