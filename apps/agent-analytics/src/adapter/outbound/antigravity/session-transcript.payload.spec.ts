import { Effect, ParseResult, Schema } from "effect";
import { describe, expect, it } from "vitest";

import { SessionTranscriptStepPayload } from "./session-transcript.payload.js";

describe("正常系", () => {
  it("step_index が 0 のステップおよび tool_calls・truncated_fields をデコードできること", () => {
    // Act
    const decoded = Schema.decodeUnknownSync(SessionTranscriptStepPayload)({
      step_index: 0,
      tool_calls: [{ name: "read_file", args: { Path: "/workspace/README.md" } }],
      truncated_fields: ["tool_calls"],
    });

    // Assert
    expect(decoded).toEqual({
      step_index: 0,
      tool_calls: [{ name: "read_file", args: { Path: "/workspace/README.md" } }],
      truncated_fields: ["tool_calls"],
    });
  });

  it("step_index・tool_calls・truncated_fields・args が null でもエラーにならず省略扱いへ正規化されること", () => {
    // Arrange
    const stepWithNullFields: unknown = JSON.parse(
      '{"step_index":null,"tool_calls":null,"truncated_fields":null}',
    );
    const stepWithNullArgs: unknown = JSON.parse(
      '{"step_index":1,"tool_calls":[{"name":"run_command","args":null}]}',
    );

    // Act
    const decodedNullFields = Schema.decodeUnknownSync(SessionTranscriptStepPayload)(
      stepWithNullFields,
    );
    const decodedNullArgs = Schema.decodeUnknownSync(SessionTranscriptStepPayload)(
      stepWithNullArgs,
    );

    // Assert
    expect(decodedNullFields).toEqual({});
    expect(decodedNullArgs).toEqual({
      step_index: 1,
      tool_calls: [{ name: "run_command" }],
    });
  });
});

describe("異常系", () => {
  it.each<{ readonly label: string; readonly input: unknown }>([
    { label: "step_index が負数", input: { step_index: -1 } },
    { label: "step_index が小数", input: { step_index: 1.5 } },
    { label: "step_index が NaN", input: { step_index: Number.NaN } },
    { label: "step_index が Infinity", input: { step_index: Number.POSITIVE_INFINITY } },
    { label: "step_index が -Infinity", input: { step_index: Number.NEGATIVE_INFINITY } },
    { label: "tool_calls の name が空文字", input: { step_index: 1, tool_calls: [{ name: "" }] } },
    {
      label: "tool_calls の name が null",
      input: JSON.parse('{"step_index":1,"tool_calls":[{"name":null}]}'),
    },
  ])("$label の場合、ParseError になること", async ({ input }) => {
    // Act
    const error = await Effect.runPromise(
      Effect.flip(Schema.decodeUnknown(SessionTranscriptStepPayload)(input)),
    );

    // Assert
    expect(ParseResult.isParseError(error)).toBe(true);
  });
});
