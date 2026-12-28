# @devstone/agent-analytics

Antigravity の会話ログ（トランスクリプト）からエージェントスキルの利用統計・発火理由・
サブリソース到達率を集計して可視化するアプリケーションです。

## ビルド方法

用途に応じて 2 種類のビルドコマンドを使い分けます。

- **TypeScript コンパイル（`bin` エントリ `./dist/main.js` 生成）**

  ```bash
  moon run agent-analytics:build
  ```

  `tsc -p tsconfig.build.json` で `src/`（テストファイルを除く）を `dist/` へ出力します。
  モノレポ内の `bin`（`agent-analytics`）および通常の `bun` 実行で利用します。

- **Bun 単一ファイルバンドル（`./dist/bun/agent-analytics.js` 生成）**

  ```bash
  pnpm --filter @devstone/agent-analytics build:bun
  ```

  `bun build` で依存関係を含めた単一ファイルバンドルを `dist/bun/agent-analytics.js` に出力します。
  配布や単体配置を行いたい場合に利用します。

## CLI 実行方法

ビルド後、標準入力（`stdin`）から `transcript_path`（または `transcriptPath`）を含む JSON を渡して
`statusline` サブコマンドを実行できます。

```bash
echo '{"transcript_path":"transcript.jsonl"}' | bun apps/agent-analytics/dist/main.js statusline
```

### 出力例

スキル発動回数・ツール使用回数をそれぞれカウント降順・名前昇順で 1 行出力します（0 件の項目は `none`）。

```text
Skills: notion-context-sync(2), diff-review(1) | Tools: read_file(5), run_command(2)
```

## 主な機能

### 実装済み

1. **CLI `statusline` 連携**
   - 実行中セッションの作業停止時などに、標準入力から渡されたトランスクリプト内のスキル発動回数と
     ツール使用回数を集計し、ステータスライン向けに 1 行のサマリとして出力します。

### 予定

1. **Web UI ダッシュボード**
   - 全セッションのログとメタデータを横断して集計し、以下の指標をブラウザ上で可視化します。
     - スキル別の呼び出し回数・利用ランキング
     - 死蔵スキル（`.agents/skills/` に定義されているが未呼び出しのスキル）の特定
     - セッション別履歴・ワークスペース別フィルタリング
     - トリガープロンプト（スキル発火直前の `USER_INPUT`）の逆引き一覧
     - スキル内の `references/`・`scripts/` 到達率

## データソースと設計方針

- **会話メタデータ**: `conversation_summaries.db`（Bun 標準の `bun:sqlite` 等で参照予定）
- **実行ログ**: `brain/<id>/.system_generated/logs/transcript.jsonl`
  （`truncated_fields` に `"tool_calls"` を含むステップは `transcript_full.jsonl` の該当行を参照。
  セッション開始直後などでファイルが未作成の場合はエラーにせず 0 件 `Skills: none | Tools: none` として終了し、
  `~/.gemini/antigravity/brain/` パスに実ファイルが無い場合は `~/.gemini/antigravity-cli/brain/` へフォールバック）
- **スキル定義**: `.agents/skills/` 配下の `SKILL.md` および `references/`・`scripts/`
- **技術制約**: 外部 DB エンジン（DuckDB 等）は使用せず、Bun ランタイム（`@effect/platform-bun` および
  Bun / Node.js 互換の標準 API）と `Effect-TS`（`Effect.Schema`, `@effect/cli` 等）で型安全に実装します。
