import { Effect, ParseResult, Schema } from "effect";
import { describe, expect, it } from "vitest";

import { UsageCountItem } from "./usage-count-item.js";

describe("正常系", () => {
  it.each([1, 42])("count が正の整数 %i の場合、デコードできること", (count) => {
    // Act
    const decoded = Schema.decodeUnknownSync(UsageCountItem)({
      name: "read_file",
      count: count,
    });

    // Assert
    expect(decoded).toEqual({
      name: "read_file",
      count: count,
    });
  });
});

describe("異常系", () => {
  it.each<{ readonly label: string; readonly input: unknown }>([
    { label: "name が空文字", input: { name: "", count: 1 } },
    { label: "count が 0", input: { name: "read_file", count: 0 } },
    { label: "count が負数", input: { name: "read_file", count: -1 } },
    { label: "count が小数", input: { name: "read_file", count: 1.5 } },
    { label: "count が NaN", input: { name: "read_file", count: Number.NaN } },
    { label: "count が Infinity", input: { name: "read_file", count: Number.POSITIVE_INFINITY } },
    {
      label: "count が -Infinity",
      input: { name: "read_file", count: Number.NEGATIVE_INFINITY },
    },
    { label: "count が null", input: JSON.parse('{"name":"read_file","count":null}') },
  ])("$label の場合、ParseError になること", async ({ input }) => {
    // Act
    const error = await Effect.runPromise(Effect.flip(Schema.decodeUnknown(UsageCountItem)(input)));

    // Assert
    expect(ParseResult.isParseError(error)).toBe(true);
  });
});
