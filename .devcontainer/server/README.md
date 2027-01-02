# Server

開発用に用意している Linux サーバー環境で動作する Dev Container です。
SSH、Orca、Cursor エージェントの常駐先です。

## Orca データのマウント構成

- コンテナ内の `~/.orca` はホスト側の `${HOME}/.orca-devstone` へ分離バインドマウントしています。
- イメージ再ビルド時のシークレットストア鍵変動を防ぐため、`.devcontainer/script/initialize-command.sh`
  が初回生成する `${HOME}/.orca-devstone/machine-id` を `/etc/machine-id` へ読み取り専用マウントします。
- Dev Container 経由以外で初回 `docker compose up` を実行する場合は、先に
  `.devcontainer/script/initialize-command.sh` を実行してください。
