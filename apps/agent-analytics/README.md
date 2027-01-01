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

- **単一バイナリビルド（`./dist/agent-analytics` 生成）**

  ```bash
  moon run agent-analytics:build-binary
  ```

  `bun build --compile` で Linux x64 / glibc 向けの単一実行バイナリを
  `dist/agent-analytics` へ出力します（`dist/` 配下のため Git 管理外です）。
  実行環境に `bun` やリポジトリのソースコードが無い状態でも単体で動作します。

## グローバル配置（インストール）

通常の `:build` タスクとは独立して、単一バイナリのビルドと配置を一括実行できます。

```bash
moon run agent-analytics:install
```

既定では `~/.gemini/bin/agent-analytics` へ権限 `0755`・同一ディレクトリ内の一時ファイルを
経由したアトミック置換で配置します。
配置先ディレクトリを変更したい場合は、環境変数 `AGENT_ANALYTICS_INSTALL_DIR` を指定します。

```bash
AGENT_ANALYTICS_INSTALL_DIR=~/custom/bin moon run agent-analytics:install
```

### Antigravity CLI 設定例

`~/.gemini/antigravity-cli/settings.json` へ設定する際は、`statusLine` に以下のように記述します。
バイナリ未配置の環境や dotfiles 再同期直後でも実行失敗を避けるため、配置済みバイナリの
存在チェックを付けて呼び出します。

```json
{
  "statusLine": {
    "type": "command",
    "command": "if [ -x ~/.gemini/bin/agent-analytics ]; then ~/.gemini/bin/agent-analytics statusline; fi",
    "enabled": true
  }
}
```

## CLI 実行方法

ビルドまたは配置後、標準入力（`stdin`）から `transcript_path`（または `transcriptPath`）を
含む JSON を渡して `statusline` サブコマンドを実行できます。

```bash
# グローバル配置済みの単一バイナリから実行
echo '{"transcript_path":"transcript.jsonl"}' | ~/.gemini/bin/agent-analytics statusline

# TypeScript ビルド成果物を bun で実行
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
