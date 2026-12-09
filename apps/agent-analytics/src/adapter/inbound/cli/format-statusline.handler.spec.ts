import { expect, it } from "vitest";

import { type GetSessionStatsOutput } from "../../../core/application/get-session-stats.output.js";

import { formatStatusline } from "./format-statusline.handler.js";

it("スキルとツールの統計を1行の statusline 文字列に整形できること", () => {
  // Arrange
  const stats: GetSessionStatsOutput = {
    skills: [
      { name: "notion-context-sync", count: 2 },
      { name: "diff-review", count: 1 },
    ],
    tools: [
      { name: "read_file", count: 5 },
      { name: "run_command", count: 2 },
    ],
  };

  // Act
  const result = formatStatusline(stats);

  // Assert
  expect(result).toBe(
    "Skills: notion-context-sync(2), diff-review(1) | Tools: read_file(5), run_command(2)",
  );
});

it.each<{
  readonly label: string;
  readonly stats: GetSessionStatsOutput;
  readonly expected: string;
}>([
  {
    label: "スキル・ツールともに 0 件",
    stats: { skills: [], tools: [] },
    expected: "Skills: none | Tools: none",
  },
  {
    label: "スキル 0 件・ツールあり",
    stats: {
      skills: [],
      tools: [
        { name: "read_file", count: 3 },
        { name: "run_command", count: 1 },
      ],
    },
    expected: "Skills: none | Tools: read_file(3), run_command(1)",
  },
  {
    label: "スキルあり・ツール 0 件",
    stats: {
      skills: [{ name: "git-commit", count: 1 }],
      tools: [],
    },
    expected: "Skills: git-commit(1) | Tools: none",
  },
])("$label の場合、0 件側が none と表記されること", ({ stats, expected }) => {
  // Act
  const result = formatStatusline(stats);

  // Assert
  expect(result).toBe(expected);
});
