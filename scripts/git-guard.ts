import { readFileSync } from "node:fs";

interface Decision {
  readonly decision: "ask" | "force_ask" | "deny";
  readonly reason?: string;
}

const ASK: Decision = { decision: "ask" };
const FAIL: Decision = { decision: "deny", reason: "コマンドの解析に失敗しました。" };
const HOOK = "フック回避の Git 操作は禁止されています。";
const PUSH = "破壊的な git push は禁止されています。";
const PUSH_ASK = "確認が必要な git push オプションが含まれています。";

const RULES: readonly (readonly ["deny" | "force_ask", RegExp, string])[] = [
  ["deny", /\bLEFTHOOK(?:_EXCLUDE)?=/iu, HOOK],
  ["deny", /\bgit\b.*\bcore\.hooksPath\b/iu, HOOK],
  ["deny", /\bgit\b.*\b(?:commit|merge|cherry-pick|rebase|revert|push)\b.*--no-verify\b/u, HOOK],
  ["deny", /\bgit\b.*\bcommit\b.*\s-n(?:\s|$)/u, HOOK],
  ["deny", /\bgit\b.*\bpush\b.*\s(?:--force|-f|--delete|-d|--mirror)(?:\s|$)/u, PUSH],
  ["force_ask", /\bgit\b.*\bpush\b.*\s--force-(?:with-lease|if-includes)(?:\s|=|$)/u, PUSH_ASK],
];

export const evaluateCommand = (command: string): Decision => {
  const parts = command
    .replaceAll(/<<-?[ \t]*['"]?(\w+)['"]?[ \t]*\n[\s\S]*?\n[ \t]*\1$/gmu, "")
    .replaceAll(/'[^']*'|"(?:\\.|[^"\\])*"/gu, '""')
    .split(/&&|\|\||[;\n|]/u);
  const hit = RULES.find(([, pattern]) => parts.some((part) => pattern.test(part)));
  return hit ? { decision: hit[0], reason: hit[2] } : ASK;
};

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && Boolean(value) && !Array.isArray(value);

const run = (): Decision => {
  try {
    const input: unknown = JSON.parse(readFileSync(0, "utf8"));
    const call = isRecord(input) && isRecord(input["toolCall"]) ? input["toolCall"] : undefined;
    const name = call?.["name"];
    if (typeof name === "string" && name !== "" && name !== "run_command") return ASK;
    const command = call && isRecord(call["args"]) ? call["args"]["CommandLine"] : undefined;
    return typeof command === "string" && command.trim() !== "" ? evaluateCommand(command) : FAIL;
  } catch {
    return FAIL;
  }
};

if (Bun.main === import.meta.path) {
  process.stdout.write(`${JSON.stringify(run())}\n`);
}
