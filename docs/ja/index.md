# monkey-story ドキュメント

[言語選択](../index.md) | [English](../en/index.md)

Garmin Connect IQ（Monkey C）向けの UI コンポーネント確認・自動スクリーンショットツールのドキュメントです。

## 目次

1. [セットアップ](./getting-started.md) — インストール、プロジェクト設定、最初の起動手順
2. [Story の書き方](./writing-stories.md) — `:render` / `:drawable` / `:view`、`getMeta()` と Override 仕様
3. [設定ファイル](./configuration.md) — `monkey-story.config.json` の項目一覧とデバイス解決の優先順位
4. [CLI と自動キャプチャ](./cli-and-capture.md) — コマンド一覧、`dev` の操作、`capture` とヘッドレス実行

## できること

| コマンド                | 概要                                                              |
| ----------------------- | ----------------------------------------------------------------- |
| `monkey-story dev`      | シミュレーターを起動し、ファイル変更を監視して自動ビルド・再起動  |
| `monkey-story capture`  | 複数デバイスで全 Story を自動撮影し、比較用の HTML レポートを生成 |
| `monkey-story build`    | 実機サイドロード用の `.prg` をビルド                              |
| `monkey-story generate` | `.monkey-story/` 配下の自動生成ファイルのみ出力                   |
