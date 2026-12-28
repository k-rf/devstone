import { Schema } from "effect";

import { UsageCountItem } from "./usage-count-item.js";

/**
 * 単一セッションのスキル発動回数およびツール使用回数の統計。
 */
export const SessionStats = Schema.Struct({
  skills: Schema.Array(UsageCountItem),
  tools: Schema.Array(UsageCountItem),
});

export type SessionStats = typeof SessionStats.Type;
