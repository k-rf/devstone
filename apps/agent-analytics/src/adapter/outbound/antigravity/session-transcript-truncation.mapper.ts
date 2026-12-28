import { type SessionTranscriptStepPayload } from "./session-transcript.payload.js";

/**
 * ステップの tool_calls が省略されており、かつ完全版トランスクリプトと step_index で突合可能かを判定する。
 * @param step - 判定対象のトランスクリプトステップ
 * @returns 完全版からの補完対象であれば true
 */
export const isToolCallsTruncatedStep = (
  step: SessionTranscriptStepPayload,
): step is SessionTranscriptStepPayload & { readonly step_index: number } =>
  step.step_index !== undefined && step.truncated_fields?.includes("tool_calls") === true;
