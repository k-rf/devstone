#!/usr/bin/env bun
import { BunContext, BunRuntime } from "@effect/platform-bun";
import { Effect, Layer } from "effect";

import { SessionTranscriptFsLive } from "./adapter/outbound/antigravity/session-transcript.fs.adapter.js";
import { runCli } from "./app.js";
import { makeStdinReaderBunLive } from "./runtime/stdin-reader-bun.js";

const mainLayer = Layer.mergeAll(
  BunContext.layer,
  makeStdinReaderBunLive(() => process.stdin),
  SessionTranscriptFsLive.pipe(Layer.provide(BunContext.layer)),
);

// メイン処理の実行。必要なレイヤーを注入し、stdout へのエラーレポート混入を防ぎつつ実行します。
BunRuntime.runMain(Effect.suspend(() => runCli(process.argv)).pipe(Effect.provide(mainLayer)), {
  disableErrorReporting: true,
});
