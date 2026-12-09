import { Effect, ParseResult, Schema } from "effect";
import { describe, expect, it } from "vitest";

import { StatuslinePayload } from "./statusline.payload.js";

describe("正常系", () => {
  it("snake_case の transcript_path を持つ JSON 文字列をデコードおよびエンコードできること", () => {
    // Arrange
    const rawJson = JSON.stringify({
      transcript_path: "/home/user/transcript.jsonl",
    });

    // Act
    const decoded = Schema.decodeUnknownSync(StatuslinePayload)(rawJson);
    const encoded = Schema.encodeSync(StatuslinePayload)(decoded);

    // Assert
    expect(decoded).toEqual({
      transcriptPath: "/home/user/transcript.jsonl",
    });
    expect(JSON.parse(encoded)).toEqual({
      transcript_path: "/home/user/transcript.jsonl",
    });
  });

  it("camelCase の transcriptPath を持つ JSON 文字列をデコードできること", () => {
    // Arrange
    const rawJson = JSON.stringify({
      transcriptPath: "/home/user/transcript.jsonl",
    });

    // Act
    const decoded = Schema.decodeUnknownSync(StatuslinePayload)(rawJson);

    // Assert
    expect(decoded).toEqual({
      transcriptPath: "/home/user/transcript.jsonl",
    });
  });

  it("余剰フィールドを含む JSON 文字列でも transcript_path を抽出できること", () => {
    // Arrange
    const rawJson = JSON.stringify({
      transcript_path: "/home/user/transcript.jsonl",
      session_id: "session-123",
      workspace: "/workspace",
    });

    // Act
    const decoded = Schema.decodeUnknownSync(StatuslinePayload)(rawJson);

    // Assert
    expect(decoded).toEqual({
      transcriptPath: "/home/user/transcript.jsonl",
    });
  });
});

describe("異常系", () => {
  it.each([
    { label: "必須キーが存在しない JSON", rawJson: JSON.stringify({ other_field: "value" }) },
    { label: "transcript_path が空文字", rawJson: JSON.stringify({ transcript_path: "" }) },
    { label: "transcript_path が空白のみ", rawJson: JSON.stringify({ transcript_path: "   " }) },
    {
      label: "transcript_path の前後に空白を含む",
      rawJson: JSON.stringify({ transcript_path: " /home/user/transcript.jsonl " }),
    },
    { label: "transcriptPath が空文字", rawJson: JSON.stringify({ transcriptPath: "" }) },
    { label: "transcriptPath が空白のみ", rawJson: JSON.stringify({ transcriptPath: "   " }) },
    {
      label: "transcriptPath の前後に空白を含む",
      rawJson: JSON.stringify({ transcriptPath: " /home/user/transcript.jsonl " }),
    },
    { label: "transcript_path が null", rawJson: '{"transcript_path":null}' },
    { label: "transcriptPath が null", rawJson: '{"transcriptPath":null}' },
    { label: "JSON 全体が null", rawJson: "null" },
    { label: "空文字列", rawJson: "" },
    { label: "不正な JSON 構文", rawJson: "{ invalid json" },
  ])("$label の場合、ParseError になること", async ({ rawJson }) => {
    // Act
    const error = await Effect.runPromise(
      Effect.flip(Schema.decodeUnknown(StatuslinePayload)(rawJson)),
    );

    // Assert
    expect(ParseResult.isParseError(error)).toBe(true);
  });
});
