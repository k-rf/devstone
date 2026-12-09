import { Schema } from "effect";

/**
 * 名前ごとの集計カウント項目。
 */
export const UsageCountItem = Schema.Struct({
  name: Schema.NonEmptyString,
  count: Schema.Number.pipe(Schema.int(), Schema.positive()),
});

export type UsageCountItem = typeof UsageCountItem.Type;
