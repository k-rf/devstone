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

    const exists = yield* fs.exists(fullPath).pipe(
      Effect.mapError(
        (error) =>
          new SessionTranscriptError({
            message: `完全版トランスクリプトの存在確認に失敗しました: ${error.message}`,
            cause: error,
          }),
      ),
    );

    return exists ? yield* readTranscriptFile(fs, fullPath) : [];
  });

/**
 * FileSystem を用いてセッショントランスクリプトを読み取る Outbound Adapter 実装 Layer。
 */
export const SessionTranscriptFsLive = Layer.effect(
  SessionTranscriptPort,
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;

    return {
      readToolCalls: (transcriptPath) =>
        Effect.gen(function* () {
          const compactSteps = yield* readTranscriptFile(fs, transcriptPath);
          const fullSteps = yield* readFullTranscriptIfNeeded(fs, transcriptPath, compactSteps);
          return mapSessionTranscriptStepsToToolCalls(compactSteps, fullSteps);
        }),
    };
  }),
);
