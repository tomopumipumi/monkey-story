# monkey-story ドキュメント

[言語選択](../index.md) | [English](../en/index.md)

Garmin Connect IQ（Monkey C）向けの UI コンポーネント確認・自動スクリーンショットツールのドキュメントです。

> **対応アプリ種別について**: 現在の主な対象は **Watch App（`watch-app`）** です。

Data Field / Watch Face / Widget などのプロジェクトでもコンポーネント単位での利用は可能ですが、アプリ種別固有のライフサイクルや API は完全にはサポートしていません（詳細は [セットアップ — 対応アプリ種別と注意事項](./getting-started.md#対応アプリ種別と注意事項) を参照してください）。

## 目次

1. [セットアップ](./getting-started.md) — インストール、プロジェクト設定、対応アプリ種別と最初の起動手順
2. [Story の書き方](./writing-stories.md) — `:render` / `:drawable` / `:view`、`getMeta()` と Override 仕様
3. [設定ファイル](./configuration.md) — `monkey-story.config.json` の項目一覧とデバイス解決の優先順位
4. [CLI と自動キャプチャ](./cli-and-capture.md) — コマンド一覧、`dev` の操作、`capture` とレポート機能・ヘッドレス実行
5. [アノテーション & VRT / AI 連携](./annotations-and-ai.md) — `annotations.json`、比較ビュー、領域オーバーレイ、`llms-full.md` の活用

## できること

| コマンド                  | 概要                                                                                |
| ------------------------- | ----------------------------------------------------------------------------------- |
| `monkey-story dev`        | シミュレーターを起動し、ファイル変更を監視して自動ビルド・再起動                    |
| `monkey-story capture`    | 複数デバイスで全 Story を自動撮影し、比較・ソース確認・結果可視化対応のレポート生成 |
| `monkey-story build`      | 実機サイドロード用の `.prg` をビルド                                                |
| `monkey-story generate`   | `.monkey-story/` 配下の自動生成ファイルのみ出力                                     |
| `monkey-story ai-context` | 同梱の AI 向けコンテキスト（`llms-full.md`）を出力・保存                            |
| `monkey-story schema`     | 同梱の JSON Schema（`config` / `annotations`）を出力・保存                          |
