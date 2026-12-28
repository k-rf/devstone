import { Effect, ParseResult, Schema } from "effect";
import { describe, expect, it } from "vitest";

import { SessionStats } from "./session-stats.js";

describe("正常系", () => {
  it("空配列および集計項目を持つ統計をデコードできること", () => {
    // Act
    const empty = Schema.decodeUnknownSync(SessionStats)({ skills: [], tools: [] });
    const filled = Schema.decodeUnknownSync(SessionStats)({
      skills: [{ name: "git-commit", count: 1 }],
      tools: [{ name: "read_file", count: 2 }],
    });

    // Assert
    expect(empty).toEqual({ skills: [], tools: [] });
    expect(filled).toEqual({
      skills: [{ name: "git-commit", count: 1 }],
      tools: [{ name: "read_file", count: 2 }],
    });
  });
});

describe("異常系", () => {
  it.each<{ readonly label: string; readonly input: unknown }>([
    {
      label: "skills に count 0 の要素を含む",
      input: { skills: [{ name: "a", count: 0 }], tools: [] },
    },
    {
      label: "tools に小数の count を含む",
      input: { skills: [], tools: [{ name: "a", count: 1.5 }] },
    },
    { label: "tools が欠落している", input: { skills: [] } },
    { label: "skills が null", input: JSON.parse('{"skills":null,"tools":[]}') },
  ])("$label の場合、ParseError になること", async ({ input }) => {
    // Act
    const error = await Effect.runPromise(Effect.flip(Schema.decodeUnknown(SessionStats)(input)));

    // Assert
    expect(ParseResult.isParseError(error)).toBe(true);
  });
});
