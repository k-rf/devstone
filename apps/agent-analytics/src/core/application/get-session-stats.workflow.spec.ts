import { Effect, Layer } from "effect";
import { describe, expect, it, vi } from "vitest";

import {
  SessionTranscriptError,
  SessionTranscriptPort,
} from "../port/outbound/antigravity/session-transcript.port.js";

import { getSessionStatsWorkflow } from "./get-session-stats.workflow.js";

describe("正常系", () => {
  it("指定された transcriptPath を Port へ渡し、取得したツール呼び出しの集計結果を返せること", async () => {
    // Arrange
    const readToolCalls = vi.fn(() =>
      Effect.succeed([
        {
          toolName: "read_file",
          readFilePath: "/home/user/.agents/skills/commit-plan/SKILL.md",
        },
        {
          toolName: "run_command",
        },
      ]),
    );
    const SessionTranscriptMock = Layer.succeed(SessionTranscriptPort, {
      readToolCalls: readToolCalls,
    });

    const program = getSessionStatsWorkflow({
      transcriptPath: "/workspace/logs/transcript.jsonl",
    }).pipe(Effect.provide(SessionTranscriptMock));

    // Act
    const output = await Effect.runPromise(program);

    // Assert
    expect(readToolCalls).toHaveBeenCalledTimes(1);
    expect(readToolCalls).toHaveBeenCalledWith("/workspace/logs/transcript.jsonl");
    expect(output).toEqual({
      skills: [{ name: "commit-plan", count: 1 }],
      tools: [
        { name: "read_file", count: 1 },
        { name: "run_command", count: 1 },
      ],
    });
  });
});

describe("異常系", () => {
  it("Port が SessionTranscriptError を返した場合、指定パスが渡されたうえでエラーが伝播すること", async () => {
    // Arrange
    const readToolCalls = vi.fn(() =>
      Effect.fail(new SessionTranscriptError({ message: "トランスクリプト読み込み失敗" })),
    );
    const SessionTranscriptErrorMock = Layer.succeed(SessionTranscriptPort, {
      readToolCalls: readToolCalls,
    });

    const program = getSessionStatsWorkflow({
      transcriptPath: "/workspace/logs/missing.jsonl",
    }).pipe(Effect.provide(SessionTranscriptErrorMock));

    // Act
    const error = await Effect.runPromise(Effect.flip(program));

    // Assert
    expect(readToolCalls).toHaveBeenCalledTimes(1);
    expect(readToolCalls).toHaveBeenCalledWith("/workspace/logs/missing.jsonl");
    expect(error).toBeInstanceOf(SessionTranscriptError);
    expect(error.message).toBe("トランスクリプト読み込み失敗");
  });
});
