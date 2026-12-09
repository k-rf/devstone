import { Array, HashMap, Option, Order } from "effect";

import { type SessionStats } from "./session-stats.js";
import { type ToolCallEntry } from "./tool-call-entry.js";
import { type UsageCountItem } from "./usage-count-item.js";

const SKILL_PATH_PATTERN = /(?:^|\/)skills\/([^/]+)\/SKILL\.md$/u;

const usageCountOrder: Order.Order<UsageCountItem> = Order.combine(
  Order.reverse(Order.mapInput(Order.number, (item: UsageCountItem) => item.count)),
  Order.mapInput(Order.string, (item: UsageCountItem) => item.name),
);

const extractSkillName = (entry: ToolCallEntry): readonly string[] => {
  if (entry.readFilePath === undefined) return [];

  const matched = SKILL_PATH_PATTERN.exec(entry.readFilePath);
  return matched?.[1] === undefined ? [] : [matched[1]];
};

const countAndSort = (names: readonly string[]): readonly UsageCountItem[] => {
  const counts = names.reduce<HashMap.HashMap<string, number>>((acc, name) => {
    const currentCount = Option.getOrElse(HashMap.get(acc, name), () => 0);
    return HashMap.set(acc, name, currentCount + 1);
  }, HashMap.empty<string, number>());

  const items = [...HashMap.entries(counts)].map(([name, count]) => ({
    name: name,
    count: count,
  }));

  return Array.sort(items, usageCountOrder);
};

/**
 * ツール呼び出し履歴からスキル発動回数とツール使用回数を集計するドメイン関数。
 * @param toolCalls - セッション内で実行されたツール呼び出し一覧
 * @returns カウント降順・名前昇順でソートされたセッション統計
 */
export const aggregateSessionStats = (toolCalls: readonly ToolCallEntry[]): SessionStats => {
  const skillNames = toolCalls.flatMap((entry) => extractSkillName(entry));
  const toolNames = toolCalls.map((entry) => entry.toolName);

  return {
    skills: countAndSort(skillNames),
    tools: countAndSort(toolNames),
  };
};
