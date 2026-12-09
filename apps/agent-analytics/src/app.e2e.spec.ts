import path from "node:path";

import { BunContext } from "@effect/platform-bun";
import { Effect, Layer, ParseResult } from "effect";
import { vol } from "memfs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SessionTranscriptFsLive } from "./adapter/outbound/antigravity/session-transcript.fs.adapter.js";
import { runCli } from "./app.js";
import { StdinReadError, StdinReader } from "./runtime/stdin-reader.js";
import { FileSystemMock } from "./test-utils/file-system.mock.js";

const executeCli = (args: readonly string[]) => runCli(["node", "main.js", ...args]);

const provideTestContext = <R, E, A>(
  stdinReaderMock: Layer.Layer<StdinReader>,
  effect: Effect.Effect<A, E, R>,
) =>
  effect.pipe(
    Effect.provide(
      Layer.mergeAll(
        BunContext.layer,
        stdinReaderMock,
        SessionTranscriptFsLive.pipe(Layer.provide(FileSystemMock)),
      ),
    ),
  );

const transcriptPath = path.join(process.cwd(), "transcript.jsonl");

beforeEach(() => {
  vol.reset();
  vol.mkdirSync(process.cwd(), { recursive: true });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("正常系", () => {
  it("statusline サブコマンドが stdin の JSON からトランスクリプトを読み取り、1行サマリを出力すること", async () => {
    // Arrange
    const logSpy = vi.spyOn(console, "log");
    const transcriptLines = [
      JSON.stringify({
        step_index: 1,
        tool_calls: [
          {
            name: "read_file",
            args: { Path: '"/workspace/.agents/skills/notion-context-sync/SKILL.md"' },
          },
          {
            name: "run_command",
            args: { CommandLine: "git status" },
          },
        ],
      }),
    ].join("\n");

    vol.fromJSON({
      [transcriptPath]: transcriptLines,
    });

    const StdinReaderMock = Layer.succeed(StdinReader, {
      readAll: Effect.succeed(JSON.stringify({ transcript_path: transcriptPath })),
    });

    // Act
    await Effect.runPromise(provideTestContext(StdinReaderMock, executeCli(["statusline"])));

    // Assert
    expect(logSpy).toHaveBeenCalledTimes(1);
    expect(logSpy).toHaveBeenCalledWith(
      "Skills: notion-context-sync(1) | Tools: read_file(1), run_command(1)",
    );
  });

  it("transcript.jsonl がまだ存在しない場合、エラーにならず Skills: none | Tools: none を出力すること", async () => {
    // Arrange
    const logSpy = vi.spyOn(console, "log");
    const missingTranscriptPath = path.join(
      process.cwd(),
      ".gemini",
      "antigravity",
      "brain",
      "session-new",
      ".system_generated",
      "logs",
      "transcript.jsonl",
    );
    const StdinReaderMissingTranscriptMock = Layer.succeed(StdinReader, {
      readAll: Effect.succeed(JSON.stringify({ transcript_path: missingTranscriptPath })),
    });

    // Act
    await Effect.runPromise(
      provideTestContext(StdinReaderMissingTranscriptMock, executeCli(["statusline"])),
    );

    // Assert
    expect(logSpy).toHaveBeenCalledTimes(1);
    expect(logSpy).toHaveBeenCalledWith("Skills: none | Tools: none");
  });

  it("stdin の transcript_path が .gemini/antigravity/brain/ を指していても、.gemini/antigravity-cli/brain/ 配下の実ログから1行サマリを出力すること", async () => {
    // Arrange
    const logSpy = vi.spyOn(console, "log");
    const requestedPath = path.join(
      process.cwd(),
      ".gemini",
      "antigravity",
      "brain",
      "session-cli",
      ".system_generated",
      "logs",
      "transcript.jsonl",
    );
    const actualCliDir = path.join(
      process.cwd(),
      ".gemini",
      "antigravity-cli",
      "brain",
      "session-cli",
      ".system_generated",
      "logs",
    );
    const actualCliPath = path.join(actualCliDir, "transcript.jsonl");

    vol.mkdirSync(actualCliDir, { recursive: true });
    vol.fromJSON({
      [actualCliPath]: JSON.stringify({
        step_index: 1,
        tool_calls: [{ name: "run_command" }],
      }),
    });

    const StdinReaderAntigravityPathMock = Layer.succeed(StdinReader, {
      readAll: Effect.succeed(JSON.stringify({ transcript_path: requestedPath })),
    });

    // Act
    await Effect.runPromise(
      provideTestContext(StdinReaderAntigravityPathMock, executeCli(["statusline"])),
    );

    // Assert
    expect(logSpy).toHaveBeenCalledTimes(1);
    expect(logSpy).toHaveBeenCalledWith("Skills: none | Tools: run_command(1)");
  });
});

describe("異常系", () => {
  it("stdin の JSON が不正な場合、エラーログを stderr へ出力して ParseError で失敗すること", async () => {
    // Arrange
    const errorSpy = vi.spyOn(console, "error");
    const StdinReaderInvalidJsonMock = Layer.succeed(StdinReader, {
      readAll: Effect.succeed("invalid-json"),
    });

    // Act
    const error = await Effect.runPromise(
      Effect.flip(provideTestContext(StdinReaderInvalidJsonMock, executeCli(["statusline"]))),
    );

    // Assert
    expect(ParseResult.isParseError(error)).toBe(true);
    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining("Error:"));
  });

  it("stdin の読み込みが失敗した場合、エラーログを stderr へ出力して StdinReadError で失敗すること", async () => {
    // Arrange
    const errorSpy = vi.spyOn(console, "error");
    const StdinReaderErrorMock = Layer.succeed(StdinReader, {
      readAll: Effect.fail(new StdinReadError({ message: "標準入力の読み込みに失敗しました" })),
    });

    // Act
    const error = await Effect.runPromise(
      Effect.flip(provideTestContext(StdinReaderErrorMock, executeCli(["statusline"]))),
    );

    // Assert
    expect(error).toBeInstanceOf(StdinReadError);
    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledWith("Error: 標準入力の読み込みに失敗しました");
  });
});
