# Writing Stories

[Back to top](./index.md) | [日本語](../ja/writing-stories.md)

Name story files `*.stories.mc`. Define a `module` annotated with `(:story)` containing `getStories()` (required) and `getMeta()` (optional).

> Each `*.stories.mc` module name must be unique across your project; duplicate module names will fail generation.

## Render Modes (Specify Exactly One)

Each story dictionary must specify one of `:render`, `:drawable`, or `:view`.

| Key         | `Method` Signature                                                 | Use Case                            |
| ----------- | ------------------------------------------------------------------ | ----------------------------------- |
| `:render`   | `fn(dc)` or `fn(dc, props)`                                        | Function-based rendering components |
| `:drawable` | `fn()` or `fn(props)` -> `WatchUi.Drawable`                        | `WatchUi.Drawable` subclasses       |
| `:view`     | `fn()` or `fn(props)` -> `WatchUi.View` or `[View, InputDelegate]` | Full screens and input handling     |

> **Tip for Data Field / Watch Face projects**: Because the runner executes as a `watch-app`, passing `WatchUi.DataField` or `WatchUi.WatchFace` subclasses directly to `:view` may not behave as expected. Prefer extracting rendering logic into `:render` or `:drawable` and supplying mock data via `:props`.

### `:render` Example

```monkeyc
{
    :name => "In Progress",
    :render => new Method(ProgressRender, :render),
    :props => ["TODAY", 2, 5] as Array
}
```

### `:drawable` Example

```monkeyc
{
    :name => "Focused Card",
    :drawable => new Method(CardStories, :createCard),
    :props => { :title => "Release v1.0", :focused => true },
    :teardown => new Method(CardStories, :teardownCard)
}
```

### `:view` Example

```monkeyc
{
    :name => "Interactive Screen",
    :setup => new Method(ListStories, :setupData),
    :view => new Method(ListStories, :createScreen),
    :teardown => new Method(ListStories, :resetData)
}
```

## Story Keys

| Key                               | Type                     | Description                                                                             |
| --------------------------------- | ------------------------ | --------------------------------------------------------------------------------------- |
| `:name`                           | `String`                 | Display label (defaults to `"Story 0"`, `"Story 1"`, etc.). Non-ASCII characters work   |
| `:render` / `:drawable` / `:view` | `Method`                 | Render or view factory method (specify only one)                                        |
| `:props`                          | Any                      | Argument passed to the method (invoked with props only when the key exists)             |
| `:setup`                          | `Method`                 | Runs right before rendering or view creation (`fn()`)                                   |
| `:teardown`                       | `Method`                 | Runs when switching stories or closing the view (`fn()`)                                |
| `:animate`                        | `Number` / `Boolean`     | Redraw interval in ms for `dev` (min `50`). `true` uses `100ms`                         |
| `:beforeRender`                   | `Method` / `null`        | Overrides or disables `getMeta()` `:beforeRender`                                       |
| `:devices`                        | `Array<String>` / `null` | Overrides or clears `getMeta()` `:devices`                                              |
| `:excludeDevices`                 | `Array<String>` / `null` | Overrides or clears `getMeta()` `:excludeDevices`                                       |
| `:capture`                        | `Dictionary` / `null`    | Overrides `getMeta()` `:capture` per key, or resets with `null`                         |

> **Non-ASCII `:name` / `:title` values**: During `capture`, story names and folder paths are automatically UTF-8 percent-encoded on Connect IQ 3.0.0+ devices and decoded by the CLI. Symbols like `°` and non-ASCII text remain intact on Windows/localized environments, keeping HTML report labels and "Jump to source" highlighting working reliably (devices below CIQ 3.0.0 fall back to raw output).

## `getMeta()` and Override Rules

Shared settings for all stories in a module can be placed in `getMeta()`.
If a story defines the same key, **the story value overrides `getMeta()`**.

| Key               | Type                | Scope                       | Override Behavior on Story                                                                                        |
| ----------------- | ------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `:title`          | `String`            | Tree path                   | Path in the story tree (e.g. `"Components/Card"`). Auto-generated from file path if omitted                       |
| `:beforeRender`   | `Method` (`fn(dc)`) | `dev` / `build` / `capture` | Runs right before `:render` / `:drawable`. Replace with another method, or disable with `:beforeRender => null`   |
| `:devices`        | `Array<String>`     | `capture`                   | Capture only matching devices (`*` wildcard supported). Replace on story, or clear with `null` / `[]`             |
| `:excludeDevices` | `Array<String>`     | `capture`                   | Skip matching devices during capture (`*` wildcard supported). Replace on story, or clear with `null` / `[]`      |
| `:capture`        | `Dictionary`        | `capture`                   | Accepts `{ :settleMs, :delayMs, :skip }`. Story overrides specified keys only; `:capture => null` resets all keys |

### Example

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
        // Shared grid underlay
    }
}
```

## Related

- [Configuration](./configuration.md)
- [CLI & Capture](./cli-and-capture.md)