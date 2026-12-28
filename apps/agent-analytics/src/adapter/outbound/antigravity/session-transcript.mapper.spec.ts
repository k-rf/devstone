import { expect, it } from "vitest";

import { mapSessionTranscriptStepsToToolCalls } from "./session-transcript.mapper.js";
import { type SessionTranscriptStepPayload } from "./session-transcript.payload.js";

it("ファイル読み取りツールの Path や AbsolutePath をアンエスケープ・正規化して抽出できること", () => {
  // Arrange
  const compactSteps: readonly SessionTranscriptStepPayload[] = [
    {
      step_index: 1,
    },
    {
      step_index: 2,
      truncated_fields: ["content"],
      tool_calls: [
        {
          name: "read_file",
          args: {
            Path: '"/home/devstone/.agents/skills/notion-context-sync/SKILL.md"',
          },
        },
        {
          name: "view_file",
          args: {
            AbsolutePath: "/home/devstone/.agents/skills/commit-plan/SKILL.md",
          },
        },
        {
          name: "read_file",
          args: {
            Path: String.raw`\"/home/devstone/.agents/skills/escaped-skill/SKILL.md\"`,
          },
        },
        {
          name: "read_file",
          args: {
            Path: String.raw`C:\Users\dev\.agents\skills\win-raw\SKILL.md`,
          },
        },
        {
          name: "view_file",
          args: {
            Path: String.raw`"C:\\Users\\dev\\.agents\\skills\\win-json\\SKILL.md"`,
          },
        },
        {
          name: "read_file",
          args: {
            Path: String.raw`"\uZZZZ"`,
          },
        },
        {
          name: "edit_file",
          args: {
            Path: "/home/devstone/.agents/skills/ignored-skill/SKILL.md",
          },
        },
        {
          name: "run_command",
        },
      ],
    },
  ];

  // Act
  const result = mapSessionTranscriptStepsToToolCalls(compactSteps, []);

  // Assert
  expect(result).toEqual([
    {
      toolName: "read_file",
      readFilePath: "/home/devstone/.agents/skills/notion-context-sync/SKILL.md",
    },
    {
      toolName: "view_file",
      readFilePath: "/home/devstone/.agents/skills/commit-plan/SKILL.md",
    },
    {
      toolName: "read_file",
      readFilePath: "/home/devstone/.agents/skills/escaped-skill/SKILL.md",
    },
    {
      toolName: "read_file",
      readFilePath: "C:/Users/dev/.agents/skills/win-raw/SKILL.md",
    },
    {
      toolName: "view_file",
      readFilePath: "C:/Users/dev/.agents/skills/win-json/SKILL.md",
    },
    {
      toolName: "read_file",
      readFilePath: '"/uZZZZ"',
    },
    {
      toolName: "edit_file",
    },
    {
      toolName: "run_command",
    },
  ]);
});

it.each<{ readonly label: string; readonly pathValue: unknown }>([
  { label: "空文字", pathValue: "" },
  { label: "JSON クォート空文字", pathValue: '""' },
  { label: "空白のみ", pathValue: "   " },
  { label: "非文字列", pathValue: 123 },
])(
  "Path が $label の場合でも有効な AbsolutePath がフォールバック選択されること",
  ({ pathValue }) => {
    // Arrange
    const compactSteps: readonly SessionTranscriptStepPayload[] = [
      {
        step_index: 1,
        tool_calls: [
          {
            name: "read_file",
            args: {
              Path: pathValue,
              AbsolutePath: "/workspace/.agents/skills/fallback-skill/SKILL.md",
            },
          },
        ],
      },
    ];

    // Act
    const result = mapSessionTranscriptStepsToToolCalls(compactSteps, []);

    // Assert
    expect(result).toEqual([
      {
        toolName: "read_file",
        readFilePath: "/workspace/.agents/skills/fallback-skill/SKILL.md",
      },
    ]);
  },
);

it("truncated_fields に tool_calls が含まれる場合、step_index: 0 を含め完全版から補完し step_index 欠落要素とは誤マッチしないこと", () => {
  // Arrange
  const compactSteps: readonly SessionTranscriptStepPayload[] = [
    {
      step_index: 0,
      truncated_fields: ["tool_calls"],
      tool_calls: [{ name: "run_command" }],
    },
    {
      step_index: 3,
      truncated_fields: ["tool_calls"],
      tool_calls: [{ name: "read_file" }],
    },
    {
      step_index: 4,
      truncated_fields: ["tool_calls"],
      tool_calls: [{ name: "run_command" }],
    },
    {
      step_index: 5,
      truncated_fields: ["tool_calls"],
    },
    {
      step_index: 6,
      truncated_fields: ["tool_calls"],
      tool_calls: [{ name: "should_not_fallback" }],
    },
    {
      truncated_fields: ["tool_calls"],
      tool_calls: [{ name: "compact_without_index" }],
    },
  ];

  const fullSteps: readonly SessionTranscriptStepPayload[] = [
    {
      tool_calls: [{ name: "wrong_full_without_index" }],
    },
    {
      step_index: 0,
      tool_calls: [
        {
          name: "read_file",
          args: {
            Path: "/home/devstone/.agents/skills/zero-step-skill/SKILL.md",
          },
        },
      ],
    },
    {
      step_index: 3,
      tool_calls: [
        {
          name: "read_file",
          args: {
            Path: "/home/devstone/.agents/skills/diff-review/SKILL.md",
          },
        },
      ],
    },
    {
      step_index: 5,
    },
    {
      step_index: 6,
      tool_calls: [],
    },
  ];

  // Act
  const result = mapSessionTranscriptStepsToToolCalls(compactSteps, fullSteps);

  // Assert
  expect(result).toEqual([
    {
      toolName: "read_file",
      readFilePath: "/home/devstone/.agents/skills/zero-step-skill/SKILL.md",
    },
    {
      toolName: "read_file",
      readFilePath: "/home/devstone/.agents/skills/diff-review/SKILL.md",
    },
    {
      toolName: "run_command",
    },
    {
      toolName: "compact_without_index",
    },
  ]);
});
