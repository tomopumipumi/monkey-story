# セットアップ

[トップに戻る](./index.md) | [English](../en/getting-started.md)

## 動作環境

- **Node.js**: 20 以上
- **Garmin Connect IQ SDK**: `monkeyc` / `monkeydo` / `connectiq` が実行できること
  - 環境変数 `GARMIN_SDK_BIN`（または `CONNECTIQ_SDK_BIN` / `CIQ_SDK_BIN`）が未設定でも、SDK Manager の `current-sdk.cfg` から自動検出します。
- **Linux で `capture` を使う場合**: `xdotool`、`imagemagick`（ヘッドレス実行する場合は `xvfb`、任意で `openbox`）

```bash
# Debian / Ubuntu
sudo apt-get update && sudo apt-get install -y xdotool imagemagick xvfb openbox
```

## 1. インストール

Garmin プロジェクトのルートでインストールします。

```bash
npm install -D monkey-story
# または
pnpm add -D monkey-story
```

## 2. `monkey.jungle` と `.gitignore` の設定

本番ビルドに Story ファイルを含めないよう、`monkey.jungle` に以下を追加します。

```ini
base.excludeAnnotations = story
```

自動生成ファイルとビルド出力を Git 管理から外すため、`.gitignore` に以下を追加します。

```gitignore
.monkey-story/
monkey-story-dist/
```

## 3. 最初の Story を作成

`source/` 配下に `*.stories.mc` を作成します。

```monkeyc
import Toybox.Graphics;
import Toybox.Lang;

(:story)
module SampleStories {
    function getMeta() as Dictionary {
        return {
            :title => "Components/Sample"
        };
    }

    function getStories() as Array<Dictionary> {
        return [
            {
                :name => "Default",
                :render => new Method(SampleStories, :renderSample),
                :props => "Hello"
            }
        ] as Array<Dictionary>;
    }

    function renderSample(dc as Graphics.Dc, text as String) as Void {
        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
        dc.drawText(
            dc.getWidth() / 2,
            dc.getHeight() / 2,
            Graphics.FONT_MEDIUM,
            text,
            Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER
        );
    }
}
```

## 4. 起動する

```bash
# シミュレーターでプレビュー（変更を自動監視）
npx monkey-story dev

# 全対応デバイスを撮影して HTML レポートをブラウザで表示
npx monkey-story capture --serve --open
```

> 開発者キー（`-y` / `GARMIN_KEY_PATH` / `developerKey`）が未指定の場合、`.monkey-story/developer_key.der` に一時キーを自動生成して使用します。

## 次のステップ

- [Story の書き方](./writing-stories.md)
- [設定ファイル](./configuration.md)
