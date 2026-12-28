# アノテーション & VRT / AI 連携

[トップに戻る](./index.md) | [English](../en/annotations-and-ai.md)

`monkey-story` は特定の VRT エンジンや AI モデルを本体に抱え込まず、標準 JSON Schema（`annotations.schema.json`）・レポートビューアの可視化機能・AI 向けコンテキスト（`llms-full.md`）を提供する設計になっています。好みの VRT ツール、CI スクリプト、AI コーディングエージェントを自由に組み合わせられます。

## 仕組み

レポートディレクトリ（`index.html` / `report.json` と同階層）に `annotations.json` を配置します。

```text
.monkey-story/report/
├── index.html
├── report.json
├── images/
│   └── <deviceId>/<000-slug>.png
├── annotations.json      # 外部からのレビュー・VRT 結果（任意）
└── vrt/                  # 比較用画像などユーザー配置ファイル（再撮影時も保持）
    ├── before/
    └── diff/
```

### 読み込み動作

- **HTTP 経由**（`monkey-story capture --serve` や静的ホスティング等）: 起動時に `./annotations.json` を自動で `fetch` します（存在しない `404` は無視されます）。
- **`file://` 直開き**: ブラウザの制約により自動 `fetch` はブロックされます。ツールバーの「注釈読込」ボタン、またはページへのドラッグ＆ドロップでローカルの `annotations.json` を読み込めます。

### 再キャプチャ時のクリーンアップ

`monkey-story capture` を再実行したときの挙動は次の通りです。

- `images/` は削除・再生成され、`index.html` と `report.json` は上書きされます。
- `annotations.json` は、古いレビュー結果が新しいスクリーンショットと食い違うのを防ぐため **デフォルトで削除** されます。
- 残したい場合は `--keep-annotations`（または `monkey-story.config.json` の `capture.keepAnnotations: true`）を指定してください。
- `vrt/` など、レポートディレクトリ内にユーザーが配置したその他のファイル・フォルダは削除されません。

## スキーマと TypeScript 型

npm パッケージには `annotations.schema.json`（v1）が同梱されており、対応する TypeScript 型（`AnnotationsDocument`、`ReportAnnotation`、`CaptureReportData` 等）もエクスポートされています。

```ts
import type { AnnotationsDocument } from "monkey-story";
```

### 記述例

```json
{
	"$schema": "[https://unpkg.com/monkey-story/annotations.schema.json](https://unpkg.com/monkey-story/annotations.schema.json)",
	"version": 1,
	"generatedAt": "2026-12-28T12:00:00Z",
	"summary": {
		"title": "PR #42 Visual Review",
		"status": "warn",
		"description": "main ブランチとのピクセル差分および AI レイアウトチェック結果。",
		"baseline": { "label": "main", "branch": "main", "commit": "a1b2c3d" },
		"metrics": [
			{ "label": "Changed", "value": 2, "tone": "warn" },
			{ "label": "Max Diff", "value": 4.82, "unit": "%", "tone": "warn" }
		]
	},
	"sources": {
		"vrt": { "label": "VRT", "kind": "vrt" },
		"ai": { "label": "AI Reviewer", "kind": "ai", "model": "gemini-2.5-pro" }
	},
	"annotations": [
		{
			"id": "ai-fr745-000",
			"source": "ai",
			"target": {
				"storyId": "Components/TodoCard::Active High Priority",
				"device": "fr745"
			},
			"severity": "error",
			"label": "タイトルが枠外にはみ出し",
			"message": "フォント拡大により右端がクリップしています。",
			"details": "フォントサイズを下げるか、`StoryTheme.truncateText` で省略表示してください。",
			"tags": ["layout", "overflow"],
			"metrics": [
				{ "label": "Diff", "value": 4.82, "unit": "%", "tone": "warn" }
			],
			"images": {
				"before": "vrt/before/fr745/000-components-todocard-active-high-priority.png",
				"diff": "vrt/diff/fr745/000-components-todocard-active-high-priority.png"
			},
			"regions": [
				{
					"shape": "rect",
					"units": "ratio",
					"x": 0.15,
					"y": 0.35,
					"width": 0.7,
					"height": 0.2,
					"label": "はみ出し箇所"
				}
			],
			"codeLocation": {
				"file": "source/components/TodoCard.stories.mc",
				"line": 12,
				"endLine": 18
			}
		}
	]
}
```

### 対象の指定（`annotations[].target`）

| `target`                                                  | 適用範囲                                     |
| --------------------------------------------------------- | -------------------------------------------- |
| `{}`                                                      | レポート全体の注釈（サマリーバナー内に表示） |
| `{ "storyId": "<stories[].id>" }`                         | 対象 Story の全デバイス共通                  |
| `{ "storyId": "<stories[].id>", "device": "<deviceId>" }` | 特定の Story × デバイスカード                |

> 注: `storyId` は `report.json` の `stories[].id` と一致させます（`folderPath` と `label` を `::` で結合した形式、例: `"Components/TodoCard::Active High"`）。

## レポート UI での表示機能

`annotations.json` を読み込むと、以下の機能が有効になります。

- **サマリーバナー**: ステータスバッジ・ベースライン情報・集計メトリクス・リンク・レポート全体注釈を表示（折りたたみ可能）。
- **バッジとフィルタリング**: Story ツリーとデバイスカードに重要度（`error` / `warn` / `info` / `pass`）を表示し、サイドバーから「注釈ありのみ」「重要度」「ソース」「タグ」で絞り込み可能。
- **詳細カード**: Markdown 形式の `details`、メトリクス、タグ、リンク、単体表示へ遷移できるデバイスボタンを表示。
- **比較ビュー（単体表示）**:
  - `images.before` がある場合、**比較元 (Before)** と **分割比較 (Split)** スライダータブが追加されます。
  - `images.diff` / `images.overlay` / `images.extra[]` がある場合、それぞれの切替タブが追加されます。
  - 相対画像パスはレポートルート（`index.html` のディレクトリ）基準で解決され、ルート外（`..`）を参照するパスは表示されません。
- **SVG 領域オーバーレイ**: `regions`（`rect` / `circle` / `point`、単位は `px` または `0..1` の `ratio`）をスクリーンショット上に重ねて描画し、ホバーでラベルを表示します（表示 ON/OFF 切替可）。
- **ソース行ジャンプ**: `codeLocation` をクリックすると埋め込みソースパネルが開き、該当ファイルの指定行へスクロールします。

## VRT ツール & AI エージェントとの連携（`llms-full.md`）

npm パッケージには、Story の書き方・設定・CLI・`report.json`・`annotations.json` の仕様を 1 ファイルにまとめた `llms-full.md` と `annotations.schema.json` が同梱されています。

### コンテキストとスキーマの取得方法

- **`devDependencies` にインストール済みの場合**: `node_modules/monkey-story/llms-full.md` と `node_modules/monkey-story/annotations.schema.json` を直接参照できます。
- **`npx` 経由で実行している場合（`node_modules` が手元にない場合）**: CLI コマンドから実行中バージョンと一致するファイルをそのまま出力・保存できます。

  ```bash
  npx monkey-story ai-context
  npx monkey-story schema annotations
  # ファイルとして書き出す場合:
  npx monkey-story ai-context -o .monkey-story/llms-full.md
  npx monkey-story schema annotations -o .monkey-story/annotations.schema.json
  ```

- **CDN 経由**: `https://unpkg.com/monkey-story/llms-full.md` および `https://unpkg.com/monkey-story/annotations.schema.json` からも参照できます。

### おすすめのワークフロー（VRT → AI）

複数機種を撮影するプロジェクトでは、まずローカルの VRT ツールで差分のある画像だけを抽出し、引っかかった画像だけを AI エージェントに渡すとトークン消費を抑えられます。

1. 任意の VRT ツールで 2 つのキャプチャ結果を比較する（例: `reg-cli`。Windows でもパス区切りには `/` を使用してください）

   ```bash
   npx reg-cli \
     .monkey-story-after/report/images \
     .monkey-story-before/report/images \
     .monkey-story-after/report/vrt/diff \
     -J .monkey-story-after/report/vrt/reg.json
   ```

2. AI エージェントへ `llms-full.md` と `annotations.schema.json`、VRT の出力先を伝えて実行する

   ```text
   まず `npx monkey-story ai-context` と `npx monkey-story schema annotations` を実行して仕様を確認してください（devDependencies にある場合は node_modules/monkey-story/ 配下を直接参照）。
   その上で .monkey-story-after/report/vrt/reg.json の failedItems（まずは fr745 のみ）を確認し、images.diff・regions・codeLocation を含めた .monkey-story-after/report/annotations.json を出力してください。
   ```

3. レポートを HTTP 経由（`npx monkey-story capture --serve` 等）で開くと、レビュー結果・差分タブ・領域枠がそのまま確認できます。

> ヒント: アプリ側のリポジトリで `AGENTS.md`・`GEMINI.md`・`CLAUDE.md` などを使っている場合は、`node_modules/monkey-story/llms-full.md`（または `npx monkey-story ai-context`）を参照する旨を 1 行書いておくと、毎回指示しなくても自動で前提を読み込ませられます。

## 関連ページ

- [CLI と自動キャプチャ](./cli-and-capture.md)
- [設定ファイル](./configuration.md)
