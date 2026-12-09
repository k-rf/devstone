import { Context, Data, type Effect } from "effect";

/**
 * 標準入力（stdin）の読み取りに関するエラー。
 */
export class StdinReadError extends Data.TaggedError("StdinReadError")<{
  readonly message: string;
  readonly cause?: unknown;
}> {}

/**
 * 標準入力（stdin）の全テキストをストリーム経由で読み取るためのサービス。
 */
export class StdinReader extends Context.Tag("StdinReader")<
  StdinReader,
  {
    readonly readAll: Effect.Effect<string, StdinReadError>;
  }
>() {}
