# CLI と自動キャプチャ

[トップに戻る](./index.md) | [English](../en/cli-and-capture.md)

## コマンド一覧

共通オプション: `-v, --version`（バージョン表示）、`-h, --help`（ヘルプ表示）

### `monkey-story dev`

シミュレーターを起動し、Story・ソース・リソース・`manifest.xml`・`.jungle` の変更を監視して自動ビルド＆再起動します。

```bash
npx monkey-story dev [-d <device>] [-y <key>]
```

#### シミュレーター / 実機での操作

| 操作            | 動作                                                   |
| --------------- | ------------------------------------------------------ |
| UP / DOWN       | 同じフォルダ内の前後の Story に切替                    |
| SELECT / タップ | オーバーレイ表示の切替（表示中に押すと背景モード切替） |
| MENU / 長押し   | 背景モード切替（`DARK` -> `GUIDE` -> `LIGHT`）         |
| BACK            | Story ツリーのメニューに戻る                           |

---

### `monkey-story build`

Story 一覧を単体の `.prg` ファイルにビルドします。実機ウォッチの `GARMIN/APPS/` にコピーすれば実機でそのまま確認できます。

```bash
npx monkey-story build [-d <device>] [-y <key>] [-o <output.prg>]
```

- デフォルト出力先: `monkey-story-dist/monkey-story-<device>.prg`

---

### `monkey-story generate`

ビルドやシミュレーター起動を行わず、`.monkey-story/generated/` 配下のファイル（`StoryRegistry.mc`、`manifest.xml`、`monkey-story.jungle` 等）だけを生成します。

```bash
npx monkey-story generate [-d <device>] [-y <key>]
```

---

### `monkey-story capture`

対象デバイスごとに Story を順番に描画してウィンドウを撮影し、HTML レポート（`index.html`、`report.json`、`images/`）を生成します。

```bash
npx monkey-story capture [options]
```

#### オプション一覧

| オプション             | 説明                                                                                                       |
| ---------------------- | ---------------------------------------------------------------------------------------------------------- |
| `--devices <ids>`      | 対象デバイス ID（カンマ区切り、複数回指定可）                                                              |
| `-d, --device <id>`    | 単一デバイスを追加指定                                                                                     |
| `-y, --key <path>`     | 開発者キーのパス                                                                                           |
| `-o, --out <dir>`      | レポートの出力先ディレクトリ                                                                               |
| `--delay <ms>`         | `ready` 後の待機時間（デフォルト: `900`）                                                                  |
| `--settle <ms>`        | 描画後から `ready` までの待機時間（デフォルト: `250`）                                                     |
| `--timeout <ms>`       | 1 デバイスあたりの総タイムアウト上限（未指定時は進捗ベースのストール検知）                                 |
| `--sdk <dir>`          | Connect IQ SDK の `bin` ディレクトリを上書き                                                               |
| `--capture-cmd <cmd>`  | 独自のスクリーンショットコマンドを指定（`{output}` に PNG パスを展開、環境変数 `MONKEY_STORY_OUT` も設定） |
| `--no-start-simulator` | シミュレーターの自動停止・起動・終了を行わない（手動管理したシミュレーターをそのまま使用）                 |
| `--serve`              | 完了後にローカル HTTP サーバーでレポートを配信                                                             |
| `-p, --port <port>`    | `--serve` 時のポート番号（指定時は自動で `--serve` が有効。未指定時は `4173`、使用中なら空きポートを使用） |
| `--open`               | 完了後にブラウザでレポートを開く                                                                           |
| `--display <mode>`     | Linux のディスプレイ方式（`auto` / `gui` / `xvfb`、デフォルト: `auto`）                                    |
| `--headless`           | `--display xvfb` の短縮指定（Linux 向けヘッドレス撮影）                                                    |
| `--no-source`          | `.stories.mc` のソースコードをレポートに含めない                                                           |
| `--keep-annotations`   | レポートディレクトリ内の既存 `annotations.json` を削除せず保持する                                         |

#### シミュレーターの自動管理と終了コード

- **クリーン再起動と自動終了**: `--no-start-simulator` を指定しない場合、`capture` 開始時に既存の Connect IQ シミュレーターが起動していれば一度終了してから現在のディスプレイ設定（`gui` / `xvfb`）でクリーン起動します。また、全デバイスの撮影完了後（`--serve` のサーバー起動前）にシミュレーターを自動で終了します。
- **終了コード**: 1 台でもデバイス単位のビルド失敗（`build_failed`）または実行失敗（`runtime_failed`）があると、レポート出力後に終了コード `1` で終了します。

---

### `monkey-story ai-context`

実行中の `monkey-story` バージョンに同梱された AI 向けコンテキスト（`llms-full.md`）を出力・保存します。`npx` 経由で実行していて `node_modules/monkey-story/` が手元にない環境でもバージョン一致の仕様を取得できます。

```bash
npx monkey-story ai-context [-o <path>] [--path]
```

| オプション         | 説明                                                   |
| ------------------ | ------------------------------------------------------ |
| `-o, --out <path>` | 標準出力の代わりに指定パスへ `llms-full.md` を書き出す |
| `--path`           | 同梱されている `llms-full.md` の絶対パスのみを表示する |

---

### `monkey-story schema`

同梱の JSON Schema（`monkey-story.schema.json` / `annotations.schema.json`）を出力・保存します。引数を省略すると利用可能なスキーマ一覧を表示します。

```bash
npx monkey-story schema [config|annotations] [-o <path>] [--path]
```

| 指定名        | 対象ファイル               |
| ------------- | -------------------------- |
| `config`      | `monkey-story.schema.json` |
| `annotations` | `annotations.schema.json`  |

| オプション         | 説明                                                   |
| ------------------ | ------------------------------------------------------ |
| `-o, --out <path>` | 標準出力の代わりに指定パスへスキーマ JSON を書き出す   |
| `--path`           | 同梱されているスキーマファイルの絶対パスのみを表示する |

## HTML レポートの機能

生成されたレポート（`index.html`）には以下の機能が含まれます。

- **マルチデバイス比較ビュー**: フォルダツリーから Story を選択し、対象デバイスごとのスクリーンショットを並べて確認できます（デスクトップ・モバイル対応のレスポンシブレイアウト）。
- **Skipped / Error の可視化**: `:capture => { :skip => true }` や `:devices` / `:excludeDevices` によりスキップされた Story、および描画中に実行時エラーが発生した Story を `report.json` に記録し、理由やエラー内容をレポート上で確認できます。
- **ソースコードビューア**: `--no-source` を指定しない限り `.stories.mc` を埋め込み、選択中 Story の該当箇所へのジャンプ・行ハイライト・パネルの縦方向リサイズおよび最大化が行えます。
- **外部アノテーション & 比較ビュー**: レポートと同階層の `annotations.json` を読み込み（HTTP 経由の自動取得、またはファイル選択・ドラッグ＆ドロップ）、サマリー・重要度バッジ・フィルタ・Before / After / Split / Diff 比較・SVG 領域オーバーレイ・`codeLocation` からのソース行ジャンプを表示できます（詳細は [アノテーション & VRT / AI 連携](./annotations-and-ai.md)）。

## プラットフォーム別の注意点

### Windows

追加ツールのインストールは不要です。シミュレーターウィンドウを最小化せずに実行してください。キャプチャ中はスリープを自動で抑止します。

### macOS

初回実行時にターミナルまたは IDE へ「画面収録（Screen Recording）」権限の許可が必要です（システム設定 -> プライバシーとセキュリティ）。

### Linux / WSLg / Docker

- `xdotool` と `imagemagick` が必要です。
- **ヘッドレス実行（`--headless` / `--display xvfb`）**:
  - Xvfb 上でシミュレーターを起動するため、画面ロックやウィンドウのフォーカス移動の影響を受けません。WSLg で多数のデバイスを連続撮影する場合にも有効です。
  - `xvfb`（および推奨パッケージとして `openbox`）をインストールしてください。
  - 既存のシミュレーターが立ち上がっている場合も、`--no-start-simulator` 未指定であれば自動で停止してから Xvfb 内で起動し直します。
- **コンテナ内での実行**: ホスト OS のスリープ抑止はできないため、長時間の撮影時はホスト側をスリープさせないでください。

## トラブルシューティング

- **特定機種でパーミッションエラーが出る**: `monkey-story` はビルド時に非対応パーミッションエラーを検知すると、生成した仮 `manifest.xml` から該当パーミッションを外して自動でリトライします。
- **描画が重い Story で撮影が途中で途切れる**: 対象の `getMeta()` または Story で `:capture => { :settleMs => 500 }` のように待機時間を延ばすか、CLI の `--settle` / `--delay` を増やしてください。
- **アニメーション Story のキャプチャが不安定になる**: アニメーション用の Story に `:capture => { :skip => true }` を付け、キャプチャ確認は静止状態の Story で行う運用を推奨します（[Story の書き方](./writing-stories.md)）。
- **Data Field / Watch Face 向けのコードがビルド・実行できない**: ランナーは `watch-app` として動作するため、Data Field や Watch Face 固有のクラス・API に直接依存するコードは動作しないことがあります。描画ロジックを分離して `:render` / `:drawable` と `:props` で確認してください。
