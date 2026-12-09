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
import { FileSystemMock } from "../../../test-utils/file-system.mock.js";

import { SessionTranscriptFsLive } from "./session-transcript.fs.adapter.js";

const logsDir = path.join(process.cwd(), "logs");
const compactPath = path.join(logsDir, "transcript.jsonl");
const fullPath = path.join(logsDir, "transcript_full.jsonl");

const testLayer = SessionTranscriptFsLive.pipe(Layer.provide(FileSystemMock));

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
    const FileSystemSpyMock = FileSystem.layerNoop({
      readFileString: readFileStringSpy,
      exists: existsSpy,
    });
    const spyLayer = SessionTranscriptFsLive.pipe(Layer.provide(FileSystemSpyMock));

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
    expect(existsSpy).toHaveBeenCalledTimes(1);
    expect(existsSpy).toHaveBeenCalledWith(fullPath);
  });

  it.each([
    { label: "通常パス", targetPath: compactPath },
    {
      label: "antigravity/brain パス（フォールバック先も未存在）",
      targetPath: path.join(
        process.cwd(),
        ".gemini",
        "antigravity",
        "brain",
        "session-empty",
        ".system_generated",
        "logs",
        "transcript.jsonl",
      ),
    },
  ])(
    "transcript.jsonl がまだ存在しない場合（$label）、空配列を返すこと",
    async ({ targetPath }) => {
      // Arrange
      const program = Effect.gen(function* () {
        const port = yield* SessionTranscriptPort;
        return yield* port.readToolCalls(targetPath);
      }).pipe(Effect.provide(testLayer));

      // Act
      const result = await Effect.runPromise(program);

      // Assert
      expect(result).toEqual([]);
    },
  );

  it(".gemini/antigravity/brain/ のパスが存在しない場合、.gemini/antigravity-cli/brain/ へフォールバックし完全版も補完して読み取れること", async () => {
    // Arrange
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
    const cliLogsDir = path.join(
      process.cwd(),
      ".gemini",
      "antigravity-cli",
      "brain",
      "session-cli",
      ".system_generated",
      "logs",
    );
    const cliCompactPath = path.join(cliLogsDir, "transcript.jsonl");
    const cliFullPath = path.join(cliLogsDir, "transcript_full.jsonl");

    vol.mkdirSync(cliLogsDir, { recursive: true });
    vol.fromJSON({
      [cliCompactPath]: JSON.stringify({
        step_index: 1,
        truncated_fields: ["tool_calls"],
        tool_calls: [],
      }),
      [cliFullPath]: JSON.stringify({
        step_index: 1,
        tool_calls: [
          {
            name: "read_file",
            args: { Path: "/workspace/.agents/skills/git-commit/SKILL.md" },
          },
        ],
      }),
    });

    const program = Effect.gen(function* () {
      const port = yield* SessionTranscriptPort;
      return yield* port.readToolCalls(requestedPath);
    }).pipe(Effect.provide(testLayer));

    // Act
    const result = await Effect.runPromise(program);

    // Assert
    expect(result).toEqual([
      {
        toolName: "read_file",
        readFilePath: "/workspace/.agents/skills/git-commit/SKILL.md",
      },
    ]);
  });

  it(".gemini/antigravity/brain/ と .gemini/antigravity-cli/brain/ の両方に存在する場合、渡された元のパスを優先すること", async () => {
    // Arrange
    const primaryDir = path.join(
      process.cwd(),
      ".gemini",
      "antigravity",
      "brain",
      "session-both",
      ".system_generated",
      "logs",
    );
    const fallbackDir = path.join(
      process.cwd(),
      ".gemini",
      "antigravity-cli",
      "brain",
      "session-both",
      ".system_generated",
      "logs",
    );
    const primaryPath = path.join(primaryDir, "transcript.jsonl");
    const fallbackPath = path.join(fallbackDir, "transcript.jsonl");

    vol.mkdirSync(primaryDir, { recursive: true });
    vol.mkdirSync(fallbackDir, { recursive: true });
    vol.fromJSON({
      [primaryPath]: JSON.stringify({
        step_index: 1,
        tool_calls: [{ name: "primary_tool" }],
      }),
      [fallbackPath]: JSON.stringify({
        step_index: 1,
        tool_calls: [{ name: "fallback_tool" }],
      }),
    });

    const program = Effect.gen(function* () {
      const port = yield* SessionTranscriptPort;
      return yield* port.readToolCalls(primaryPath);
    }).pipe(Effect.provide(testLayer));

    // Act
    const result = await Effect.runPromise(program);

    // Assert
    expect(result).toEqual([{ toolName: "primary_tool" }]);
  });

  it.each([
    {
      label: "Windows 区切り文字",
      primaryPath: String.raw`C:\Users\dev\.gemini\antigravity\brain\session-win\.system_generated\logs\transcript.jsonl`,
      expectedFallbackPath: String.raw`C:\Users\dev\.gemini\antigravity-cli\brain\session-win\.system_generated\logs\transcript.jsonl`,
    },
    {
      label: "Windows と POSIX の混在区切り文字",
      primaryPath: String.raw`C:\Users\dev\.gemini/antigravity/brain/session-mixed/.system_generated/logs/transcript.jsonl`,
      expectedFallbackPath: String.raw`C:\Users\dev\.gemini/antigravity-cli/brain/session-mixed/.system_generated/logs/transcript.jsonl`,
    },
    {
      label: "先頭区切り文字なしの相対パス",
      primaryPath: ".gemini/antigravity/brain/session-rel/.system_generated/logs/transcript.jsonl",
      expectedFallbackPath:
        ".gemini/antigravity-cli/brain/session-rel/.system_generated/logs/transcript.jsonl",
    },
  ])(
    "$label の .gemini/antigravity/brain/ パスでも .gemini/antigravity-cli/brain/ へフォールバックできること",
    async ({ primaryPath, expectedFallbackPath }) => {
      // Arrange
      const readFileStringSpy = vi.fn(() =>
        Effect.succeed(JSON.stringify({ step_index: 1, tool_calls: [{ name: "run_command" }] })),
      );
      const FileSystemFallbackMock = FileSystem.layerNoop({
        exists: (targetPath) => Effect.succeed(targetPath === expectedFallbackPath),
        readFileString: readFileStringSpy,
      });
      const fallbackLayer = SessionTranscriptFsLive.pipe(Layer.provide(FileSystemFallbackMock));

      const program = Effect.gen(function* () {
        const port = yield* SessionTranscriptPort;
        return yield* port.readToolCalls(primaryPath);
      }).pipe(Effect.provide(fallbackLayer));

      // Act
      const result = await Effect.runPromise(program);

      // Assert
      expect(result).toEqual([{ toolName: "run_command" }]);
      expect(readFileStringSpy).toHaveBeenCalledWith(expectedFallbackPath);
    },
  );
});

describe("異常系", () => {
  it("transcriptPath がディレクトリなど読み込めない対象の場合、SessionTranscriptError を返すこと", async () => {
    // Arrange
    vol.mkdirSync(compactPath, { recursive: true });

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

  it("transcript.jsonl の存在確認が失敗した場合、SessionTranscriptError を返すこと", async () => {
    // Arrange
    const FileSystemPrimaryExistsErrorMock = FileSystem.layerNoop({
      exists: (targetPath) =>
        Effect.fail(
          new SystemError({
            reason: "Unknown",
            module: "FileSystem",
            method: "exists",
            pathOrDescriptor: targetPath,
            cause: new Error("simulated primary exists error"),
          }),
        ),
    });
    const failingPrimaryExistsLayer = SessionTranscriptFsLive.pipe(
      Layer.provide(FileSystemPrimaryExistsErrorMock),
    );

    const program = Effect.gen(function* () {
      const port = yield* SessionTranscriptPort;
      return yield* port.readToolCalls(compactPath);
    }).pipe(Effect.provide(failingPrimaryExistsLayer));

    // Act
    const error = await Effect.runPromise(Effect.flip(program));

    // Assert
    expect(error).toBeInstanceOf(SessionTranscriptError);
    expect(error.message).toContain("トランスクリプトファイルの存在確認に失敗しました");
  });

  it("フォールバック先トランスクリプトの存在確認が失敗した場合、SessionTranscriptError を返すこと", async () => {
    // Arrange
    const primaryPath = "/home/user/.gemini/antigravity/brain/session-err/transcript.jsonl";
    const fallbackPath = "/home/user/.gemini/antigravity-cli/brain/session-err/transcript.jsonl";
    const FileSystemFallbackExistsErrorMock = FileSystem.layerNoop({
      exists: (targetPath) =>
        targetPath === fallbackPath
          ? Effect.fail(
              new SystemError({
                reason: "Unknown",
                module: "FileSystem",
                method: "exists",
                pathOrDescriptor: targetPath,
                cause: new Error("simulated fallback exists error"),
              }),
            )
          : Effect.succeed(false),
    });
    const failingFallbackExistsLayer = SessionTranscriptFsLive.pipe(
      Layer.provide(FileSystemFallbackExistsErrorMock),
    );

    const program = Effect.gen(function* () {
      const port = yield* SessionTranscriptPort;
      return yield* port.readToolCalls(primaryPath);
    }).pipe(Effect.provide(failingFallbackExistsLayer));

    // Act
    const error = await Effect.runPromise(Effect.flip(program));

    // Assert
    expect(error).toBeInstanceOf(SessionTranscriptError);
    expect(error.message).toContain("トランスクリプトファイルの存在確認に失敗しました");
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
    const FileSystemExistsErrorMock = FileSystem.layerNoop({
      readFileString: () =>
        Effect.succeed(
          JSON.stringify({
            step_index: 1,
            truncated_fields: ["tool_calls"],
          }),
        ),
      exists: (targetPath) =>
        targetPath === compactPath
          ? Effect.succeed(true)
          : Effect.fail(
              new SystemError({
                reason: "Unknown",
                module: "FileSystem",
                method: "exists",
                pathOrDescriptor: targetPath,
                cause: new Error("simulated exists error"),
              }),
            ),
    });
    const failingExistsLayer = SessionTranscriptFsLive.pipe(
      Layer.provide(FileSystemExistsErrorMock),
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
