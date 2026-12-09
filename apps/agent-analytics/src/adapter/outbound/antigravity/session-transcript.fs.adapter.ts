import path from "node:path";

import { FileSystem } from "@effect/platform";
import { Effect, Layer, Schema } from "effect";

import {
  SessionTranscriptError,
  SessionTranscriptPort,
} from "../../../core/port/outbound/antigravity/session-transcript.port.js";

import { isToolCallsTruncatedStep } from "./session-transcript-truncation.mapper.js";
import { mapSessionTranscriptStepsToToolCalls } from "./session-transcript.mapper.js";
import { SessionTranscriptStepPayload } from "./session-transcript.payload.js";

const SessionTranscriptStepFromJsonPayload = Schema.parseJson(SessionTranscriptStepPayload);
const ANTIGRAVITY_BRAIN_PATH_PATTERN = /(^|[/\\])\.gemini([/\\])antigravity([/\\])brain([/\\])/u;

const toAntigravityCliTranscriptPath = (transcriptPath: string): string | undefined => {
  const replaced = transcriptPath.replace(
    ANTIGRAVITY_BRAIN_PATH_PATTERN,
    "$1.gemini$2antigravity-cli$3brain$4",
  );
  return replaced === transcriptPath ? undefined : replaced;
};

const checkFileExists = (
  fs: FileSystem.FileSystem,
  filePath: string,
  errorMessagePrefix: string,
): Effect.Effect<boolean, SessionTranscriptError> =>
  fs.exists(filePath).pipe(
    Effect.mapError(
      (error) =>
        new SessionTranscriptError({
          message: `${errorMessagePrefix}: ${error.message}`,
          cause: error,
        }),
    ),
  );

const resolveExistingTranscriptPath = (
  fs: FileSystem.FileSystem,
  transcriptPath: string,
): Effect.Effect<string | undefined, SessionTranscriptError> =>
  Effect.gen(function* () {
    const primaryExists = yield* checkFileExists(
      fs,
      transcriptPath,
      "トランスクリプトファイルの存在確認に失敗しました",
    );
    if (primaryExists) return transcriptPath;

    const fallbackPath = toAntigravityCliTranscriptPath(transcriptPath);
    if (fallbackPath === undefined) return;

    const fallbackExists = yield* checkFileExists(
      fs,
      fallbackPath,
      "トランスクリプトファイルの存在確認に失敗しました",
    );
    return fallbackExists ? fallbackPath : undefined;
  });

const parseJsonlContent = (
  content: string,
): Effect.Effect<readonly SessionTranscriptStepPayload[], SessionTranscriptError> => {
  const lines = content
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  return Effect.all(
    lines.map((line) =>
      Schema.decodeUnknown(SessionTranscriptStepFromJsonPayload)(line).pipe(
        Effect.mapError(
          (error) =>
            new SessionTranscriptError({
              message: `トランスクリプト行のパースに失敗しました: ${error.message}`,
              cause: error,
            }),
        ),
      ),
    ),
  );
};

const readTranscriptFile = (
  fs: FileSystem.FileSystem,
  filePath: string,
): Effect.Effect<readonly SessionTranscriptStepPayload[], SessionTranscriptError> =>
  fs.readFileString(filePath).pipe(
    Effect.mapError(
      (error) =>
        new SessionTranscriptError({
          message: `トランスクリプトファイルの読み込みに失敗しました: ${error.message}`,
          cause: error,
        }),
    ),
    Effect.flatMap((content) => parseJsonlContent(content)),
  );

const readFullTranscriptIfNeeded = (
  fs: FileSystem.FileSystem,
  transcriptPath: string,
  compactSteps: readonly SessionTranscriptStepPayload[],
): Effect.Effect<readonly SessionTranscriptStepPayload[], SessionTranscriptError> =>
  Effect.gen(function* () {
    const needsFull = compactSteps.some((step) => isToolCallsTruncatedStep(step));
    if (!needsFull) return [];

    const fullPath = path.join(path.dirname(transcriptPath), "transcript_full.jsonl");
    if (path.resolve(fullPath) === path.resolve(transcriptPath)) return [];

    const exists = yield* checkFileExists(
      fs,
      fullPath,
      "完全版トランスクリプトの存在確認に失敗しました",
    );

    return exists ? yield* readTranscriptFile(fs, fullPath) : [];
  });

/**
 * FileSystem を用いてセッショントランスクリプトを読み取る Outbound Adapter 実装 Layer。
 * 指定パスが未存在の場合は `.gemini/antigravity/brain/` から `.gemini/antigravity-cli/brain/` へのフォールバックを確認し、
 * いずれにも存在しない場合は空配列を返す。
 */
export const SessionTranscriptFsLive = Layer.effect(
  SessionTranscriptPort,
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;

    return {
      readToolCalls: (transcriptPath) =>
        Effect.gen(function* () {
          const resolvedPath = yield* resolveExistingTranscriptPath(fs, transcriptPath);
          if (resolvedPath === undefined) return [];

          const compactSteps = yield* readTranscriptFile(fs, resolvedPath);
          const fullSteps = yield* readFullTranscriptIfNeeded(fs, resolvedPath, compactSteps);
          return mapSessionTranscriptStepsToToolCalls(compactSteps, fullSteps);
        }),
    };
  }),
);
