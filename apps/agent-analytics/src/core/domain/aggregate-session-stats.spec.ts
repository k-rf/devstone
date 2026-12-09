import { expect, it } from "vitest";

import { aggregateSessionStats } from "./aggregate-session-stats.js";
import { type ToolCallEntry } from "./tool-call-entry.js";

it("スキル発動回数とツール使用回数をそれぞれカウント降順・名前昇順で集計できること", () => {
  // Arrange
  const toolCalls: readonly ToolCallEntry[] = [
    {
      toolName: "read_file",
      readFilePath: "/workspace/.agents/skills/notion-context-sync/SKILL.md",
    },
    {
      toolName: "view_file",
      readFilePath: "/workspace/.agents/skills/diff-review/SKILL.md",
    },
    {
      toolName: "read_file",
      readFilePath: "skills/notion-context-sync/SKILL.md",
    },
    {
      toolName: "read_file",
      readFilePath: "/workspace/README.md",
    },
    {
      toolName: "read_file",
    },
    {
      toolName: "run_command",
    },
    {
      toolName: "edit_file",
    },
  ];

  // Act
  const result = aggregateSessionStats(toolCalls);

  // Assert
  expect(result).toEqual({
    skills: [
      { name: "notion-context-sync", count: 2 },
      { name: "diff-review", count: 1 },
    ],
    tools: [
      { name: "read_file", count: 4 },
      { name: "edit_file", count: 1 },
      { name: "run_command", count: 1 },
      { name: "view_file", count: 1 },
    ],
  });
});

it("スキルのカウントが同率の場合、スキル名の昇順で並ぶこと", () => {
  // Arrange
  const toolCalls: readonly ToolCallEntry[] = [
    { toolName: "read_file", readFilePath: "/workspace/.agents/skills/zeta-skill/SKILL.md" },
    { toolName: "read_file", readFilePath: "/workspace/.agents/skills/alpha-skill/SKILL.md" },
    { toolName: "read_file", readFilePath: "/workspace/.agents/skills/mid-skill/SKILL.md" },
  ];

  // Act
  const result = aggregateSessionStats(toolCalls);

  // Assert
  expect(result.skills).toEqual([
    { name: "alpha-skill", count: 1 },
    { name: "mid-skill", count: 1 },
    { name: "zeta-skill", count: 1 },
  ]);
});

it("ツール呼び出しが空の場合、skills と tools がともに空配列になること", () => {
  // Act
  const result = aggregateSessionStats([]);

  // Assert
  expect(result).toEqual({
    skills: [],
    tools: [],
  });
});

it.each([
  { label: "接頭辞付きディレクトリ名", readFilePath: "/workspace/my-skills/foo/SKILL.md" },
  { label: "ネストされたサブディレクトリ", readFilePath: "/workspace/skills/a/b/SKILL.md" },
  { label: "末尾拡張子違い", readFilePath: "/workspace/skills/foo/SKILL.md.bak" },
  { label: "スキル名が空のスラッシュ連続", readFilePath: "/workspace/skills//SKILL.md" },
  { label: "skills ディレクトリなしの SKILL.md", readFilePath: "/workspace/SKILL.md" },
  { label: "空文字パス", readFilePath: "" },
])("偽陽性境界パス（$label）はスキルとして集計されないこと", ({ readFilePath }) => {
  // Act
  const result = aggregateSessionStats([
    {
      toolName: "read_file",
      readFilePath: readFilePath,
    },
  ]);

  // Assert
  expect(result).toEqual({
    skills: [],
    tools: [{ name: "read_file", count: 1 }],
  });
});

it("__proto__ や constructor のような特殊キー名でも消失せず集計できること", () => {
  // Arrange
  const toolCalls: readonly ToolCallEntry[] = [
    { toolName: "__proto__", readFilePath: "skills/__proto__/SKILL.md" },
    { toolName: "__proto__", readFilePath: "skills/__proto__/SKILL.md" },
    { toolName: "constructor", readFilePath: "skills/constructor/SKILL.md" },
    { toolName: "toString", readFilePath: "skills/toString/SKILL.md" },
  ];

  // Act
  const result = aggregateSessionStats(toolCalls);

  // Assert
  expect(result).toEqual({
    skills: [
      { name: "__proto__", count: 2 },
      { name: "constructor", count: 1 },
      { name: "toString", count: 1 },
    ],
    tools: [
      { name: "__proto__", count: 2 },
      { name: "constructor", count: 1 },
      { name: "toString", count: 1 },
    ],
  });
});
