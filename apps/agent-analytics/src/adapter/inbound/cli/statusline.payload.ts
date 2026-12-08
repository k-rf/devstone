import { Schema } from "effect";

const NormalizedStatuslinePayload = Schema.Struct({
  transcriptPath: Schema.NonEmptyTrimmedString,
});

const SnakeCaseStatuslinePayload = Schema.Struct({
  transcript_path: Schema.NonEmptyTrimmedString,
}).pipe(
  Schema.transform(NormalizedStatuslinePayload, {
    strict: true,
    decode: (payload) => ({ transcriptPath: payload.transcript_path }),
    encode: (normalized) => ({ transcript_path: normalized.transcriptPath }),
  }),
);

/**
 * statusline の標準入力（stdin）から受け取る JSON ペイロードのスキーマ。
 * transcript_path（snake_case）および transcriptPath（camelCase）の両方を受け付けます。
 */
export const StatuslinePayload = Schema.parseJson(
  Schema.Union(SnakeCaseStatuslinePayload, NormalizedStatuslinePayload),
);

export type StatuslinePayload = typeof StatuslinePayload.Type;
