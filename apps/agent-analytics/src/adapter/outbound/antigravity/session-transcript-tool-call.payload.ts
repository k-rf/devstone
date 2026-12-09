import { Schema } from "effect";

/**
 * トランスクリプト行に含まれる単一のツール呼び出しペイロード。
 */
export const SessionTranscriptToolCallPayload = Schema.Struct({
  name: Schema.NonEmptyString,
  args: Schema.optionalWith(
    Schema.Record({
      key: Schema.String,
      value: Schema.Unknown,
    }),
    { nullable: true },
  ),
});

export type SessionTranscriptToolCallPayload = typeof SessionTranscriptToolCallPayload.Type;
