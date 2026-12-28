import { Option, Schema } from "effect";

import { type ToolCallEntry } from "../../../core/domain/tool-call-entry.js";

import { type SessionTranscriptToolCallPayload } from "./session-transcript-tool-call.payload.js";
import { isToolCallsTruncatedStep } from "./session-transcript-truncation.mapper.js";
import { type SessionTranscriptStepPayload } from "./session-transcript.payload.js";

const FILE_READ_TOOL_NAMES: ReadonlySet<string> = new Set(["read_file", "view_file"]);

const decodeJsonString = Schema.decodeUnknownOption(Schema.parseJson(Schema.String));

const parseQuotedPath = (rawPath: string): Option.Option<string> => {
  if (rawPath.startsWith(String.raw`\"`) && rawPath.endsWith(String.raw`\"`)) {
    return Option.flatMap(decodeJsonString(`"${rawPath}"`), decodeJsonString);
  }

  if (rawPath.startsWith('"') && rawPath.endsWith('"')) {
    return decodeJsonString(rawPath);
  }

  return Option.none();
};

const normalizePathCandidate = (rawValue: unknown): string | undefined => {
  if (typeof rawValue !== "string") return undefined;

  const normalized = Option.getOrElse(parseQuotedPath(rawValue), () => rawValue).replaceAll(
    "\\",
    "/",
  );
  return normalized.trim().length > 0 ? normalized : undefined;
};

const extractReadFilePath = (toolCall: SessionTranscriptToolCallPayload): string | undefined => {
  if (!FILE_READ_TOOL_NAMES.has(toolCall.name)) return undefined;

  return (
    normalizePathCandidate(toolCall.args?.["Path"]) ??
    normalizePathCandidate(toolCall.args?.["AbsolutePath"])
  );
};

const toToolCallEntry = (toolCall: SessionTranscriptToolCallPayload): ToolCallEntry => {
  const readFilePath = extractReadFilePath(toolCall);
  return readFilePath === undefined
    ? { toolName: toolCall.name }
    : { toolName: toolCall.name, readFilePath: readFilePath };
};

const buildFullStepMap = (
  fullSteps: readonly SessionTranscriptStepPayload[],
): ReadonlyMap<number, SessionTranscriptStepPayload> =>
  new Map(
    fullSteps.flatMap((step) =>
      step.step_index === undefined ? [] : [[step.step_index, step] as const],
    ),
  );

const resolveStepToolCalls = (
  step: SessionTranscriptStepPayload,
  fullStepMap: ReadonlyMap<number, SessionTranscriptStepPayload>,
): readonly SessionTranscriptToolCallPayload[] => {
  if (!isToolCallsTruncatedStep(step)) {
    return step.tool_calls ?? [];
  }

  const matchedFullStep = fullStepMap.get(step.step_index);
  return matchedFullStep?.tool_calls ?? step.tool_calls ?? [];
};

/**
 * コンパクト版および完全版のトランスクリプトステップ群をマージし、ドメインの ToolCallEntry 配列に変換する。
 * @param compactSteps - transcript.jsonl から読み取ったステップ配列
 * @param fullSteps - transcript_full.jsonl から読み取ったステップ配列
 * @returns ドメインのツール呼び出しエントリ配列
 */
export const mapSessionTranscriptStepsToToolCalls = (
  compactSteps: readonly SessionTranscriptStepPayload[],
  fullSteps: readonly SessionTranscriptStepPayload[],
): readonly ToolCallEntry[] => {
  const fullStepMap = buildFullStepMap(fullSteps);

  return compactSteps.flatMap((step) =>
    resolveStepToolCalls(step, fullStepMap).map((toolCall) => toToolCallEntry(toolCall)),
  );
};
