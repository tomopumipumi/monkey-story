# 設定ファイル

[トップに戻る](./index.md) | [English](../en/configuration.md)

プロジェクトルートに `monkey-story.config.json` を置くと、動作をカスタマイズできます。設定ファイルがなくてもデフォルト値と `monkey.jungle` / `manifest.xml` から自動解決されます。

## 設定例

```json
{
	"$schema": "https://unpkg.com/monkey-story/monkey-story.schema.json",
	"stories": ["source/**/*.stories.mc"],
	"device": "fr265",
	"manifestPath": "manifest.xml",
	"junglePaths": ["monkey.jungle"],
	"typecheckLevel": 3,
	"capture": {
		"devices": ["fr265", "venu3", "fenix7"],
		"display": "auto",
		"delayMs": 900,
		"settleMs": 250,
		"reportDir": ".monkey-story/report",
		"includeSource": true,
		"keepAnnotations": false
	}
}
```

## ルート項目

| キー                         | 型                     | デフォルト                           | 説明                                                           |
| ---------------------------- | ---------------------- | ------------------------------------ | -------------------------------------------------------------- |
| `$schema`                    | `string`               | —                                    | エディタ補完用の JSON Schema URL                               |
| `stories`                    | `(string \| object)[]` | `["source/**/*.stories.mc"]`         | Story ファイルの探索パターン（後述）                           |
| `device`                     | `string`               | 自動解決                             | `dev` / `build` のデフォルト対象デバイス ID                    |
| `developerKey`               | `string`               | 自動解決                             | 開発者キー（`.der`）のパス                                     |
| `manifestPath`               | `string`               | `"manifest.xml"`                     | アプリの `manifest.xml` のパス                                 |
| `junglePaths`                | `string[]`             | `["monkey.jungle"]`                  | 参照する `.jungle` ファイルのパス（複数指定可）                |
| `sourcePaths`                | `string[]`             | `.jungle` から取得 / `["source"]`    | ソースディレクトリの明示指定                                   |
| `resourcePaths`              | `string[]`             | `.jungle` から取得 / `["resources"]` | リソースディレクトリの明示指定                                 |
| `outDir`                     | `string`               | `".monkey-story"`                    | 中間生成物の出力先ディレクトリ                                 |
| `collapseSingleChildFolders` | `boolean`              | `false`                              | 子が 1 つだけのフォルダを `"A/B"` 形式にまとめる               |
| `autoTitle`                  | `object`               | 下記参照                             | `getMeta()` の `:title` 省略時の自動命名ルール                 |
| `typecheckLevel`             | `0 \| 1 \| 2 \| 3`     | `.jungle` から取得 / `1`             | `monkeyc -l` に渡す型チェックレベル                            |
| `excludeAnnotations`         | `string[]`             | `[]`                                 | Story ビルド時に除外するアノテーション（`story` は自動で維持） |
| `capture`                    | `object`               | 下記参照                             | `monkey-story capture` のデフォルト設定                        |

> 元の `manifest.xml` は変更されません。ビルド時に `<outDir>/generated/manifest.xml` を生成し、`entry="MonkeyStoryApp"`・`type="watch-app"` への書き換えと対象デバイスの追加を行います。

### `stories` のオブジェクト記法

ディレクトリごとに `titlePrefix` を付けたい場合はオブジェクトで指定できます。

```json
{
	"stories": [
		{
			"directory": "source/components",
			"files": "**/*.stories.mc",
			"titlePrefix": "UI"
		}
	]
}
```

### `autoTitle`

- `dedupeDirectoryName` (`boolean`, デフォルト: `true`): `Button/Button.stories.mc` や `Button/index.stories.mc` の重複セグメントを `Button` にまとめます。
- `segmentFormat` (`"as-is" | "capitalize"`, デフォルト: `"as-is"`): パス各階層の先頭文字を大文字にするか指定します。

## `capture` 項目

| キー              | 型                          | デフォルト              | 説明                                                                                                                |
| ----------------- | --------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `devices`         | `string[]`                  | `manifest.xml` の全機種 | 撮影対象デバイス ID の一覧                                                                                          |
| `display`         | `"auto" \| "gui" \| "xvfb"` | `"auto"`                | Linux でのディスプレイ方式                                                                                          |
| `delayMs`         | `number`                    | `900`                   | `ready` 出力から次の Story へ進むまでの待機時間（ms）                                                               |
| `settleMs`        | `number`                    | `250`                   | 描画完了から `ready` を出力するまでの待機時間（ms）                                                                 |
| `timeoutMs`       | `number`                    | 未設定（ストール検知）  | 1 デバイスあたりの最大待機時間（ms）                                                                                |
| `reportDir`       | `string`                    | `"<outDir>/report"`     | HTML レポートと画像の出力先                                                                                         |
| `includeSource`   | `boolean`                   | `true`                  | `.stories.mc` のソースコードを HTML レポートに埋め込むか                                                            |
| `keepAnnotations` | `boolean`                   | `false`                 | 再キャプチャ時に `reportDir` 内の既存 `annotations.json` を保持するか（デフォルトは古い `annotations.json` を削除） |

## 値の優先順位

### `dev` / `build` の対象デバイス

1. CLI オプション `-d` / `--device`
2. `monkey-story.config.json` の `device`
3. 環境変数 `GARMIN_DEVICE`
4. `manifest.xml` の最初の `<iq:product>`
5. `"venu3"`

### `capture` の対象デバイス一覧

1. CLI オプション `--devices` / `-d`
2. `monkey-story.config.json` の `capture.devices`
3. `manifest.xml` のすべての `<iq:product>`

> `manifest.xml` に未記載のデバイスを指定した場合でも、生成される仮 `manifest.xml` に自動で追加してビルドします。

### 開発者キー

1. CLI オプション `-y` / `--key`
2. `monkey-story.config.json` の `developerKey`
3. 環境変数 `GARMIN_KEY_PATH`
4. `<outDir>/developer_key.der`（存在しない場合は RSA 4096bit キーを自動生成）

## 関連ページ

- [Story の書き方](./writing-stories.md)
- [CLI と自動キャプチャ](./cli-and-capture.md)
- [アノテーション & VRT / AI 連携](./annotations-and-ai.md)
