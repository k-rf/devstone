import { Schema } from "effect";

/**
 * セッション内で実行された単一のツール呼び出しエントリ。
 * ファイル読み取り系のツール呼び出しであった場合のみ、正規化済みの対象ファイルパスを readFilePath に保持する。
 */
export const ToolCallEntry = Schema.Struct({
  toolName: Schema.NonEmptyString,
  readFilePath: Schema.optional(Schema.NonEmptyString),
});

export type ToolCallEntry = typeof ToolCallEntry.Type;
