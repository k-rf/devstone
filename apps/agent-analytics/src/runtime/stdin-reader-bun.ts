import { type Readable } from "node:stream";

import { BunStream } from "@effect/platform-bun";
import { Layer, Stream } from "effect";

import { StdinReadError, StdinReader } from "./stdin-reader.js";

const toStdinReadError = (cause: unknown): StdinReadError =>
  new StdinReadError({
    message: `標準入力の読み込みに失敗しました: ${cause instanceof Error ? cause.message : String(cause)}`,
    cause: cause,
  });

/**
 * BunStream.fromReadable を用いて FD 0 ストリームから標準入力を読み取る StdinReader レイヤーを生成する。
 * @param getStdin - 読み取り元の Readable ストリームを返す関数
 * @returns StdinReader を提供する Layer
 */
export const makeStdinReaderBunLive = (getStdin: () => Readable): Layer.Layer<StdinReader> =>
  Layer.succeed(StdinReader, {
    readAll: BunStream.fromReadable(getStdin, toStdinReadError).pipe(
      Stream.decodeText("utf8"),
      Stream.mkString,
    ),
  });
