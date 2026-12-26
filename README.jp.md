# monkey-story

Garmin Connect IQ（Monkey C）向けの UI コンポーネント確認ツールです。
シミュレーター上でのコンポーネント単位のプレビュー確認を行えます。

<img src="https://github.com/user-attachments/assets/9256dc60-8d73-454a-8c0f-04911528b65e" style="width: 500px; height: auto;">
<img src="https://github.com/user-attachments/assets/11caf278-52f0-4863-b282-db81d69ebd44" style="width: 500px; height: auto;">

<img src="https://github.com/user-attachments/assets/dc27a3a3-8889-4504-95d1-3626579fca51" style="width: 700px; height: auto;">
<img src="https://github.com/user-attachments/assets/b6016917-6235-4242-9200-8560b3dadd6d" style="width: 700px; height: auto;">

シミュレーターでの閲覧だけでなく静的ファイルの生成もサポートしています。
私のGarmin アプリ（YAMAKAGE）の Story で作成したレポートを公開しています。

<img src="https://github.com/user-attachments/assets/aa3d4201-80fc-4e0d-8b6b-a15f9a2a3180" style="width: 700px; height: auto;">
<img src="https://github.com/user-attachments/assets/ecddb7eb-a7a5-41a8-b2f0-1d995ae048dd" style="width: 700px; height: auto;">

- **[YAMAKAGE キャプチャレポート デモ](https://ebd016f3.monkey-story-yamakage.pages.dev)**
- **[YAMAKAGE(Github リポジトリ)](https://github.com/tomopumipumi/yamakage/tree/main/yamakage-watch-app)**

---

## 主な機能

- **シミュレーターでのプレビュー**: ファイル変更を監視して自動ビルドし、コンポーネントや画面を切り替えながら表示を確認できます。
- **複数デバイスの自動キャプチャ**: `manifest.xml` の対応機種ごとに全 Story を自動撮影し、比較用の HTML レポートを生成します。
- **実機向けビルド**: Story 一覧を単体の `.prg` にビルドし、Garmin ウォッチ実機へサイドロードして確認できます。
- **本番ビルドへの影響なし**: Story は `(:story)` アノテーションで分離するため、通常ビルドには含まれません。

---

## 動作環境

- Node.js 20 以上
- Garmin Connect IQ SDK（`monkeyc` / `monkeydo` / `connectiq` が利用できる状態）
- Linux で `capture` を実行する場合: `xdotool`、`imagemagick`（`--headless` 実行時は `xvfb`）

---

## クイックスタート

### 1. インストール

```bash
npm install -D monkey-story
```

### 2. `monkey.jungle` の設定

通常のアプリビルドから Story を除外するため、`monkey.jungle` に以下を追加します。

```ini
base.excludeAnnotations = story
```

### 3. Story ファイルを作成

例えば以下のように状態を持たない純粋関数でUIをレンダリングしている場合は簡単です。

```monkeyc
module SampleComponent {
    function render(dc as Graphics.Dc, text as String) as Void {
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

`source/` 配下に `*.stories.mc` を作成します。

```monkeyc
import Toybox.Graphics;
import Toybox.Lang;
import SampleComponent;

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

    function renderSample(dc as Graphics.Dc, text as String) {
        SampleComponent.render(dc, text);
    }
}
```

描画方式は上記の設計だけでなく Drawableを生成する関数で描画しているケースや、一般的なViewクラスで直接描画している場合にも対応しています。

### 4. 実行

```bash
# シミュレーターを起動し、変更を監視しながらプレビュー
npx monkey-story dev

# 対応デバイスすべてを自動撮影し、HTML レポートをブラウザで開く
npx monkey-story capture --serve --open
```

> 開発者キー（`-y` または環境変数 `GARMIN_KEY_PATH`）が未指定の場合は、`.monkey-story/` 内に一時キーを自動生成してビルドします。

---

## 設定（任意）

プロジェクトルートに `monkey-story.config.json` を置くと、探索パスや対象デバイスを固定できます。

```json
{
	"$schema": "[https://unpkg.com/monkey-story/monkey-story.schema.json](https://unpkg.com/monkey-story/monkey-story.schema.json)",
	"stories": ["source/**/*.stories.mc"],
	"device": "fr265",
	"capture": {
		"devices": ["fr265", "venu3"],
		"delayMs": 900,
		"settleMs": 250
	}
}
```

---

## コマンド一覧

| コマンド                | 用途                                                             |
| ----------------------- | ---------------------------------------------------------------- |
| `monkey-story dev`      | シミュレーターを起動し、ファイル変更を監視して自動ビルド・再起動 |
| `monkey-story capture`  | 複数デバイスで Story を自動撮影し、HTML レポートを出力           |
| `monkey-story build`    | 実機サイドロード用の `.prg` ファイルをビルド                     |
| `monkey-story generate` | `.monkey-story/` 配下の自動生成ファイルのみ出力                  |

各コマンドのオプションは `npx monkey-story --help` で確認できます。

---

## ドキュメント

設定、`getMeta()` オプション、ヘッドレス実行などの詳細はドキュメントサイトを参照してください。

- **[ドキュメント](https://tomopumipumi.github.io/monkey-story/)**

## ライセンス

MIT
