import { Effect, ParseResult, Schema } from "effect";
import { describe, expect, it } from "vitest";

import { GetSessionStatsInput } from "./get-session-stats.input.js";

describe("正常系", () => {
  it("有効な transcriptPath をデコードできること", () => {
    // Act
    const decoded = Schema.decodeUnknownSync(GetSessionStatsInput)({
      transcriptPath: "/workspace/logs/transcript.jsonl",
    });

    // Assert
    expect(decoded).toEqual({
      transcriptPath: "/workspace/logs/transcript.jsonl",
    });
  });
});

describe("異常系", () => {
  it.each<{ readonly label: string; readonly input: unknown }>([
    { label: "transcriptPath が空文字", input: { transcriptPath: "" } },
    { label: "transcriptPath が空白のみ", input: { transcriptPath: "   " } },
    {
      label: "transcriptPath の前後に空白を含む",
      input: { transcriptPath: " /workspace/transcript.jsonl " },
    },
    { label: "transcriptPath が null", input: JSON.parse('{"transcriptPath":null}') },
    { label: "transcriptPath が欠落している", input: {} },
  ])("$label の場合、ParseError になること", async ({ input }) => {
    // Act
    const error = await Effect.runPromise(
      Effect.flip(Schema.decodeUnknown(GetSessionStatsInput)(input)),
    );

    // Assert
    expect(ParseResult.isParseError(error)).toBe(true);
  });
});
