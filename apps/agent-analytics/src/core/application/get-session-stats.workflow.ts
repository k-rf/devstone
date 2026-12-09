import { Effect } from "effect";

import { aggregateSessionStats } from "../domain/aggregate-session-stats.js";
import {
  SessionTranscriptPort,
  type SessionTranscriptError,
} from "../port/outbound/antigravity/session-transcript.port.js";

import { type GetSessionStatsInput } from "./get-session-stats.input.js";
import { type GetSessionStatsOutput } from "./get-session-stats.output.js";

/**
 * 指定されたセッショントランスクリプトからスキル発動回数とツール使用回数を集計する Workflow。
 * @param input - トランスクリプトパスを含む入力データ
 * @returns 集計済みのセッション統計を示す Effect
 */
export const getSessionStatsWorkflow = (
  input: GetSessionStatsInput,
): Effect.Effect<GetSessionStatsOutput, SessionTranscriptError, SessionTranscriptPort> =>
  Effect.gen(function* () {
    const transcriptPort = yield* SessionTranscriptPort;
    const toolCalls = yield* transcriptPort.readToolCalls(input.transcriptPath);
    const stats = aggregateSessionStats(toolCalls);
    return {
      skills: stats.skills,
      tools: stats.tools,
    };
  });
