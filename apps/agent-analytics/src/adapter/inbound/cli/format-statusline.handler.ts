import { type GetSessionStatsOutput } from "../../../core/application/get-session-stats.output.js";

interface StatuslineCountItem {
  readonly name: string;
  readonly count: number;
}

const formatItems = (items: readonly StatuslineCountItem[]): string =>
  items.length === 0
    ? "none"
    : items.map((item) => `${item.name}(${String(item.count)})`).join(", ");

/**
 * セッション統計を statusline 表示用の1行文字列に整形する。
 * @param stats - 集計済みのセッション統計
 * @returns statusline 用の1行サマリ文字列
 */
export const formatStatusline = (stats: GetSessionStatsOutput): string =>
  `Skills: ${formatItems(stats.skills)} | Tools: ${formatItems(stats.tools)}`;
