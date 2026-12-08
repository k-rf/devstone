import { Command } from "@effect/cli";
import { Console, Effect, Schema } from "effect";

import { GetSessionStatsInput } from "../../../core/application/get-session-stats.input.js";
import { getSessionStatsWorkflow } from "../../../core/application/get-session-stats.workflow.js";
import { StdinReader } from "../../../runtime/stdin-reader.js";

import { formatStatusline } from "./format-statusline.handler.js";
import { StatuslinePayload } from "./statusline.payload.js";

/**
 * 標準入力から statusline ペイロードを受け取り、現在セッションの統計を1行で出力する CLI コマンド。
 */
export const statuslineCommand = Command.make("statusline").pipe(
  Command.withDescription(
    "Read { transcript_path | transcriptPath } JSON from stdin and output a single-line session skill and tool usage summary for statusline",
  ),
  Command.withHandler(() =>
    Effect.gen(function* () {
      const stdinReader = yield* StdinReader;
      const rawStdin = yield* stdinReader.readAll;
      const payload = yield* Schema.decodeUnknown(StatuslinePayload)(rawStdin);
      const input = yield* Schema.decodeUnknown(GetSessionStatsInput)({
        transcriptPath: payload.transcriptPath,
      });
      const stats = yield* getSessionStatsWorkflow(input);
      yield* Console.log(formatStatusline(stats));
    }).pipe(Effect.tapError((error) => Console.error(`Error: ${error.message}`))),
  ),
);
