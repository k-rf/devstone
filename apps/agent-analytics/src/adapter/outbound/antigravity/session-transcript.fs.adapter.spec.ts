import path from "node:path";

import { FileSystem } from "@effect/platform";
import { SystemError } from "@effect/platform/Error";
import { Effect, Layer } from "effect";
import { vol } from "memfs";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  SessionTranscriptError,
  SessionTranscriptPort,
} from "../../../core/port/outbound/antigravity/session-transcript.port.js";
import { mockFileSystem } from "../../../test-utils/mock-fs.js";

import { SessionTranscriptFsLive } from "./session-transcript.fs.adapter.js";

const logsDir = path.join(process.cwd(), "logs");
const compactPath = path.join(logsDir, "transcript.jsonl");
const fullPath = path.join(logsDir, "transcript_full.jsonl");

const testLayer = SessionTranscriptFsLive.pipe(Layer.provide(mockFileSystem));

beforeEach(() => {
  vol.reset();
  vol.mkdirSync(logsDir, { recursive: true });
});

describe("正常系", () => {
  it("複数行 JSONL で truncated_fields に tool_calls が無い場合、壊れた transcript_full.jsonl があっても読まずに全行を処理できること", async () => {
    // Arrange
    const compactContent = [
      JSON.stringify({
        step_index: 0,
        tool_calls: [
          {
            name: "read_file",
            args: { Path: '"/workspace/.agents/skills/notion-context-sync/SKILL.md"' },
          },
        ],
      }),
      "",
      '  {"step_index":1,"tool_calls":[{"name":"run_command","args":null}]}  ',
      '{"step_index":2,"tool_calls":null,"truncated_fields":["content"]}',
      "",
    ].join("\n");

    vol.fromJSON({
      [compactPath]: compactContent,
      [fullPath]: "{ broken full jsonl that must not be read }",
    });

    const program = Effect.gen(function* () {
      const port = yield* SessionTranscriptPort;
      return yield* port.readToolCalls(compactPath);
    }).pipe(Effect.provide(testLayer));

    // Act
    const result = await Effect.runPromise(program);

    // Assert
    expect(result).toEqual([
      {
        toolName: "read_file",
        readFilePath: "/workspace/.agents/skills/notion-context-sync/SKILL.md",
      },
      {
        toolName: "run_command",
      },
    ]);
  });

  it("truncated_fields に tool_calls があっても step_index が欠落している場合は transcript_full.jsonl を読まないこと", async () => {
    // Arrange
    vol.fromJSON({
      [compactPath]: JSON.stringify({
        truncated_fields: ["tool_calls"],
        tool_calls: [{ name: "run_command" }],
      }),
      [fullPath]: "{ broken full jsonl that must not be read }",
    });

    const program = Effect.gen(function* () {
      const port = yield* SessionTranscriptPort;
      return yield* port.readToolCalls(compactPath);
    }).pipe(Effect.provide(testLayer));

    // Act
    const result = await Effect.runPromise(program);

    // Assert
    expect(result).toEqual([{ toolName: "run_command" }]);
  });

  it("truncated_fields に tool_calls がある場合、同ディレクトリの transcript_full.jsonl から補完できること", async () => {
    // Arrange
    const compactContent = [
      JSON.stringify({
        step_index: 1,
        tool_calls: [{ name: "run_command" }],
      }),
      JSON.stringify({
        step_index: 2,
        truncated_fields: ["tool_calls"],
        tool_calls: [],
      }),
    ].join("\n");
    const fullContent = [
      JSON.stringify({
        step_index: 1,
        tool_calls: [{ name: "run_command" }],
      }),
      JSON.stringify({
        step_index: 2,
        tool_calls: [
          {
            name: "view_file",
            args: { AbsolutePath: "/workspace/.agents/skills/git-commit/SKILL.md" },
          },
        ],
      }),
    ].join("\n");

    vol.fromJSON({
      [compactPath]: compactContent,
      [fullPath]: fullContent,
    });

    const program = Effect.gen(function* () {
      const port = yield* SessionTranscriptPort;
      return yield* port.readToolCalls(compactPath);
    }).pipe(Effect.provide(testLayer));

    // Act
    const result = await Effect.runPromise(program);

    // Assert
    expect(result).toEqual([
      { toolName: "run_command" },
      {
        toolName: "view_file",
        readFilePath: "/workspace/.agents/skills/git-commit/SKILL.md",
      },
    ]);
  });

  it("truncated_fields に tool_calls があっても transcript_full.jsonl が存在しない場合はコンパクト版にフォールバックすること", async () => {
    // Arrange
    const compactContent = JSON.stringify({
      step_index: 2,
      truncated_fields: ["tool_calls"],
      tool_calls: [{ name: "run_command" }],
    });

    vol.fromJSON({
      [compactPath]: compactContent,
    });

    const program = Effect.gen(function* () {
      const port = yield* SessionTranscriptPort;
      return yield* port.readToolCalls(compactPath);
    }).pipe(Effect.provide(testLayer));

    // Act
    const result = await Effect.runPromise(program);

    // Assert
    expect(result).toEqual([{ toolName: "run_command" }]);
  });

  it("transcriptPath 自身が transcript_full.jsonl の場合、二重読み込みせずに処理できること", async () => {
    // Arrange
    const readFileStringSpy = vi.fn((filePath: string) =>
      Effect.succeed(vol.readFileSync(filePath, "utf8") as string),
    );
    const existsSpy = vi.fn(() => Effect.succeed(true));
    const spyLayer = SessionTranscriptFsLive.pipe(
      Layer.provide(
        FileSystem.layerNoop({
          readFileString: readFileStringSpy,
          exists: existsSpy,
        }),
      ),
    );

    vol.fromJSON({
      [fullPath]: JSON.stringify({
        step_index: 1,
        truncated_fields: ["tool_calls"],
        tool_calls: [{ name: "run_command" }],
      }),
    });

    const program = Effect.gen(function* () {
      const port = yield* SessionTranscriptPort;
      return yield* port.readToolCalls(fullPath);
    }).pipe(Effect.provide(spyLayer));

    // Act
    const result = await Effect.runPromise(program);

    // Assert
    expect(result).toEqual([{ toolName: "run_command" }]);
    expect(readFileStringSpy).toHaveBeenCalledTimes(1);
    expect(existsSpy).not.toHaveBeenCalled();
  });
});

describe("異常系", () => {
  it("transcript.jsonl が存在しない場合、SessionTranscriptError を返すこと", async () => {
    // Arrange
    const program = Effect.gen(function* () {
      const port = yield* SessionTranscriptPort;
      return yield* port.readToolCalls(compactPath);
    }).pipe(Effect.provide(testLayer));

    // Act
    const error = await Effect.runPromise(Effect.flip(program));

    // Assert
    expect(error).toBeInstanceOf(SessionTranscriptError);
    expect(error.message).toContain("トランスクリプトファイルの読み込みに失敗しました");
  });

  it("transcript.jsonl に不正な JSON 行が含まれる場合、SessionTranscriptError を返すこと", async () => {
    // Arrange
    vol.fromJSON({
      [compactPath]: [
        JSON.stringify({ step_index: 0, tool_calls: [{ name: "run_command" }] }),
        "{ invalid json }",
      ].join("\n"),
    });

    const program = Effect.gen(function* () {
      const port = yield* SessionTranscriptPort;
      return yield* port.readToolCalls(compactPath);
    }).pipe(Effect.provide(testLayer));

    // Act
    const error = await Effect.runPromise(Effect.flip(program));

    // Assert
    expect(error).toBeInstanceOf(SessionTranscriptError);
    expect(error.message).toContain("トランスクリプト行のパースに失敗しました");
  });

  it("transcript_full.jsonl に不正な JSON 行が含まれる場合、SessionTranscriptError を返すこと", async () => {
    // Arrange
    vol.fromJSON({
      [compactPath]: JSON.stringify({
        step_index: 1,
        truncated_fields: ["tool_calls"],
      }),
      [fullPath]: "{ broken full jsonl }",
    });

    const program = Effect.gen(function* () {
      const port = yield* SessionTranscriptPort;
      return yield* port.readToolCalls(compactPath);
    }).pipe(Effect.provide(testLayer));

    // Act
    const error = await Effect.runPromise(Effect.flip(program));

    // Assert
    expect(error).toBeInstanceOf(SessionTranscriptError);
    expect(error.message).toContain("トランスクリプト行のパースに失敗しました");
  });

  it("完全版トランスクリプトの存在確認が失敗した場合、SessionTranscriptError を返すこと", async () => {
    // Arrange
    const failingExistsLayer = SessionTranscriptFsLive.pipe(
      Layer.provide(
        FileSystem.layerNoop({
          readFileString: () =>
            Effect.succeed(
              JSON.stringify({
                step_index: 1,
                truncated_fields: ["tool_calls"],
              }),
            ),
          exists: (targetPath) =>
            Effect.fail(
              new SystemError({
                reason: "Unknown",
                module: "FileSystem",
                method: "exists",
                pathOrDescriptor: targetPath,
                cause: new Error("simulated exists error"),
              }),
            ),
        }),
      ),
    );

    const program = Effect.gen(function* () {
      const port = yield* SessionTranscriptPort;
      return yield* port.readToolCalls(compactPath);
    }).pipe(Effect.provide(failingExistsLayer));

    // Act
    const error = await Effect.runPromise(Effect.flip(program));

    // Assert
    expect(error).toBeInstanceOf(SessionTranscriptError);
    expect(error.message).toContain("完全版トランスクリプトの存在確認に失敗しました");
  });
});
