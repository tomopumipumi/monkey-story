# CLI と自動キャプチャ

[トップに戻る](./index.md) | [English](../en/cli-and-capture.md)

## コマンド一覧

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
| `--no-start-simulator` | `connectiq` シミュレーターを自動起動しない                                                                 |
| `--serve`              | 完了後にローカル HTTP サーバーでレポートを配信                                                             |
| `-p, --port <port>`    | `--serve` 時のポート番号（デフォルト: `4173`）                                                             |
| `--open`               | 完了後にブラウザでレポートを開く                                                                           |
| `--display <mode>`     | Linux のディスプレイ方式（`auto` / `gui` / `xvfb`、デフォルト: `auto`）                                    |
| `--headless`           | `--display xvfb` の短縮指定（Linux 向けヘッドレス撮影）                                                    |
| `--no-source`          | `.stories.mc` のソースコードをレポートに含めない                                                           |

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
  - すでに別の Connect IQ シミュレーターが起動している場合は終了してから実行してください。
- **コンテナ内での実行**: ホスト OS のスリープ抑止はできないため、長時間の撮影時はホスト側をスリープさせないでください。

## トラブルシューティング

- **特定機種でパーミッションエラーが出る**: `monkey-story` はビルド時に非対応パーミッションエラーを検知すると、生成した仮 `manifest.xml` から該当パーミッションを外して自動でリトライします。
- **描画が重い Story で撮影が途中で途切れる**: 対象の `getMeta()` または Story で `:capture => { :settleMs => 500 }` のように待機時間を延ばすか、CLI の `--settle` / `--delay` を増やしてください。
- **アニメーション Story のキャプチャが不安定になる**: アニメーション用の Story に `:capture => { :skip => true }` を付け、キャプチャ確認は静止状態の Story で行う運用を推奨します（[Story の書き方](./writing-stories.md)）。
