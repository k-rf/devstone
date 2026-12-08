import { Effect, ParseResult, Schema } from "effect";
import { describe, expect, it } from "vitest";

import { ToolCallEntry } from "./tool-call-entry.js";

describe("正常系", () => {
  it("toolName のみのエントリをデコードできること", () => {
    // Act
    const decoded = Schema.decodeUnknownSync(ToolCallEntry)({
      toolName: "run_command",
    });

    // Assert
    expect(decoded).toEqual({
      toolName: "run_command",
    });
  });

  it("readFilePath を含むエントリをデコードできること", () => {
    // Act
    const decoded = Schema.decodeUnknownSync(ToolCallEntry)({
      toolName: "read_file",
      readFilePath: "/workspace/.agents/skills/git-commit/SKILL.md",
    });

    // Assert
    expect(decoded).toEqual({
      toolName: "read_file",
      readFilePath: "/workspace/.agents/skills/git-commit/SKILL.md",
    });
  });
});

describe("異常系", () => {
  it.each<{ readonly label: string; readonly input: unknown }>([
    { label: "toolName が空文字", input: { toolName: "" } },
    { label: "readFilePath が空文字", input: { toolName: "read_file", readFilePath: "" } },
    { label: "toolName が null", input: JSON.parse('{"toolName":null}') },
    {
      label: "readFilePath が null",
      input: JSON.parse('{"toolName":"read_file","readFilePath":null}'),
    },
  ])("$label の場合、ParseError になること", async ({ input }) => {
    // Act
    const error = await Effect.runPromise(Effect.flip(Schema.decodeUnknown(ToolCallEntry)(input)));

    // Assert
    expect(ParseResult.isParseError(error)).toBe(true);
  });
});
