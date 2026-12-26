# Story の書き方

[トップに戻る](./index.md) | [English](../en/writing-stories.md)

Story ファイルは `*.stories.mc` という名前で作成し、`(:story)` アノテーションを付けた `module` 内に `getStories()`（必須）と `getMeta()`（任意）を定義します。

> 各 `*.stories.mc` のモジュール名はプロジェクト全体で一意にしてください（重複すると生成時にエラーになります）。

## 描画方式（いずれか 1 つを指定）

各 Story の辞書には `:render`、`:drawable`、`:view` のいずれか 1 つを必ず指定します。

| キー        | 渡す `Method` のシグネチャ                                                 | 用途                           |
| ----------- | -------------------------------------------------------------------------- | ------------------------------ |
| `:render`   | `fn(dc)` または `fn(dc, props)`                                            | 関数ベースの描画コンポーネント |
| `:drawable` | `fn()` または `fn(props)` -> `WatchUi.Drawable`                            | `WatchUi.Drawable` サブクラス  |
| `:view`     | `fn()` または `fn(props)` -> `WatchUi.View` または `[View, InputDelegate]` | 画面全体や入力操作の確認       |

> **Data Field / Watch Face プロジェクトでのヒント**: ランナー自体は `watch-app` として動作するため、`WatchUi.DataField` や `WatchUi.WatchFace` をそのまま `:view` に渡すと期待通り動作しないことがあります。描画処理を関数や `WatchUi.Drawable` に切り出し、モック状態を `:props` で渡して `:render` / `:drawable` で確認する構成を推奨します。

### `:render` の例

```monkeyc
{
    :name => "In Progress",
    :render => new Method(ProgressRender, :render),
    :props => ["TODAY", 2, 5] as Array
}
```

### `:drawable` の例

```monkeyc
{
    :name => "Focused Card",
    :drawable => new Method(CardStories, :createCard),
    :props => { :title => "Release v1.0", :focused => true },
    :teardown => new Method(CardStories, :teardownCard)
}
```

### `:view` の例

```monkeyc
{
    :name => "Interactive Screen",
    :setup => new Method(ListStories, :setupData),
    :view => new Method(ListStories, :createScreen),
    :teardown => new Method(ListStories, :resetData)
}
```

## Story で使えるキー一覧

| キー                              | 型                       | 説明                                                                   |
| --------------------------------- | ------------------------ | ---------------------------------------------------------------------- |
| `:name`                           | `String`                 | 表示名（省略時は `"Story 0"` のように連番）。日本語や `°` なども使用可 |
| `:render` / `:drawable` / `:view` | `Method`                 | 描画または View 生成メソッド（1 つのみ指定）                           |
| `:props`                          | 任意                     | メソッドに渡す引数。キーがある場合のみ引数付きで呼び出されます         |
| `:setup`                          | `Method`                 | Story 表示・生成の直前に実行（`fn()`）                                 |
| `:teardown`                       | `Method`                 | 別 Story への切替時や画面を閉じた際に実行（`fn()`）                    |
| `:animate`                        | `Number` / `Boolean`     | `dev` での定期再描画間隔（ms、下限 `50`）。`true` の場合は `100ms`     |
| `:beforeRender`                   | `Method` / `null`        | `getMeta()` の `:beforeRender` を上書き・無効化                        |
| `:devices`                        | `Array<String>` / `null` | `getMeta()` の `:devices` を上書き・解除                               |
| `:excludeDevices`                 | `Array<String>` / `null` | `getMeta()` の `:excludeDevices` を上書き・解除                        |
| `:capture`                        | `Dictionary` / `null`    | `getMeta()` の `:capture` をキー単位で上書き・リセット                 |

> **非 ASCII 文字を含む `:name` / `:title` について**: `capture` 実行時は Connect IQ 3.0.0 以降のデバイスでログ出力を自動で UTF-8 パーセントエンコードするため、Windows 環境などでも日本語や記号（`°` 等）が文字化けせず、HTML レポートのソースコードジャンプ・行ハイライトも正しく紐づきます（CIQ 3.0.0 未満の機種では生文字列で出力されます）。

## `getMeta()` と Override 仕様

モジュール内の全 Story に共通する設定を `getMeta()` にまとめられます。
各 Story に同じキーを書いた場合は **Story 側の値で Override** されます。

| キー              | 型                  | 適用範囲                    | Story 側での Override 挙動                                                                                     |
| ----------------- | ------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `:title`          | `String`            | 階層構造                    | ツリーのパス（例 `"Components/Card"`）。省略時はファイルパスから自動生成                                       |
| `:beforeRender`   | `Method` (`fn(dc)`) | `dev` / `build` / `capture` | `:render` / `:drawable` の直前に実行。Story で別メソッドに置換、`:beforeRender => null` で無効化               |
| `:devices`        | `Array<String>`     | `capture`                   | 指定機種のみ撮影（`*` ワイルドカード可）。Story で置換、`:devices => null` または `[]` で制限解除              |
| `:excludeDevices` | `Array<String>`     | `capture`                   | 指定機種を撮影から除外（`*` ワイルドカード可）。Story で置換、`:excludeDevices => null` または `[]` で解除     |
| `:capture`        | `Dictionary`        | `capture`                   | `{ :settleMs, :delayMs, :skip }` を指定。Story では指定したキーのみ上書き、`:capture => null` で全項目リセット |

### 記述例

```monkeyc
import Toybox.Graphics;
import Toybox.Lang;

(:story)
module RadarAreaStories {
    function getMeta() as Dictionary {
        return {
            :title => "Radar/RadarArea",
            :excludeDevices => ["edge*"] as Array<String>,
            :capture => { :settleMs => 400 },
            :beforeRender => new Method(RadarAreaStories, :drawGrid)
        };
    }

    function getStories() as Array<Dictionary> {
        return [
            {
                :name => "Typical",
                :render => new Method(RadarAreaStories, :renderTypical)
            },
            {
                :name => "Area Only",
                :render => new Method(RadarAreaStories, :renderTypical),
                :beforeRender => null,
                :devices => ["venu3", "fr265"] as Array<String>,
                :capture => { :settleMs => 600 }
            },
            {
                :name => "Animated",
                :render => new Method(RadarAreaStories, :renderAnimated),
                :animate => 80,
                :capture => { :skip => true }
            }
        ] as Array<Dictionary>;
    }

    function drawGrid(dc as Graphics.Dc) as Void {
        // 共通のグリッド描画処理
    }
}
```

## 関連ページ

- [設定ファイル](./configuration.md)
- [CLI と自動キャプチャ](./cli-and-capture.md)
