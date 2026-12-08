import { Readable } from "node:stream";

import { Effect } from "effect";
import { describe, expect, it } from "vitest";

import { makeStdinReaderBunLive } from "./stdin-reader-bun.js";
import { StdinReadError, StdinReader } from "./stdin-reader.js";

describe("正常系", () => {
  it("複数チャンクやマルチバイト文字を含む Readable ストリームから全文字列を読み取れること", async () => {
    // Arrange
    const multibyteBuffer = Buffer.from('{"transcript_path":"/workspace/日本語/transcript.jsonl"}');
    const splitIndex = multibyteBuffer.indexOf(Buffer.from("日")) + 1;
    const streamLayer = makeStdinReaderBunLive(() =>
      Readable.from([
        multibyteBuffer.subarray(0, splitIndex),
        multibyteBuffer.subarray(splitIndex),
      ]),
    );

    const program = Effect.gen(function* () {
      const reader = yield* StdinReader;
      return yield* reader.readAll;
    }).pipe(Effect.provide(streamLayer));

    // Act
    const content = await Effect.runPromise(program);

    // Assert
    expect(content).toBe('{"transcript_path":"/workspace/日本語/transcript.jsonl"}');
  });
});

describe("異常系", () => {
  it("ストリームが Error で失敗した場合、StdinReadError を返すこと", async () => {
    // Arrange
    const streamLayer = makeStdinReaderBunLive(
      () =>
        new Readable({
          read: function read() {
            this.destroy(new Error("simulated stream failure"));
          },
        }),
    );

    const program = Effect.gen(function* () {
      const reader = yield* StdinReader;
      return yield* reader.readAll;
    }).pipe(Effect.provide(streamLayer));

    // Act
    const error = await Effect.runPromise(Effect.flip(program));

    // Assert
    expect(error).toBeInstanceOf(StdinReadError);
    expect(error.message).toContain("標準入力の読み込みに失敗しました: simulated stream failure");
  });

  it("ストリームが Error 以外の原因で失敗した場合も、文字列表現を含む StdinReadError を返すこと", async () => {
    // Arrange
    const streamLayer = makeStdinReaderBunLive(
      () =>
        new Readable({
          read: function read() {
            this.emit("error", "raw string failure");
          },
        }),
    );

    const program = Effect.gen(function* () {
      const reader = yield* StdinReader;
      return yield* reader.readAll;
    }).pipe(Effect.provide(streamLayer));

    // Act
    const error = await Effect.runPromise(Effect.flip(program));

    // Assert
    expect(error).toBeInstanceOf(StdinReadError);
    expect(error.message).toContain("標準入力の読み込みに失敗しました: raw string failure");
  });
});
