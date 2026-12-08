import { Schema } from "effect";

import { SessionTranscriptToolCallPayload } from "./session-transcript-tool-call.payload.js";

/**
 * トランスクリプト（JSONL）の1行分のステップペイロード。
 */
export const SessionTranscriptStepPayload = Schema.Struct({
  step_index: Schema.optionalWith(Schema.Int.pipe(Schema.nonNegative()), { nullable: true }),
  tool_calls: Schema.optionalWith(Schema.Array(SessionTranscriptToolCallPayload), {
    nullable: true,
  }),
  truncated_fields: Schema.optionalWith(Schema.Array(Schema.String), { nullable: true }),
});

export type SessionTranscriptStepPayload = typeof SessionTranscriptStepPayload.Type;
