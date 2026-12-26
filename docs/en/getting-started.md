# Getting Started

[Back to top](./index.md) | [日本語](../ja/getting-started.md)

## Requirements

- **Node.js**: 20 or later
- **Garmin Connect IQ SDK**: `monkeyc`, `monkeydo`, and `connectiq` must be available
  - If `GARMIN_SDK_BIN` (or `CONNECTIQ_SDK_BIN` / `CIQ_SDK_BIN`) is not set, monkey-story detects the active SDK from SDK Manager's `current-sdk.cfg`.
- **Linux (`capture` command only)**: `xdotool` and `imagemagick` (`xvfb` for `--headless`, optionally `openbox`)

```bash
# Debian / Ubuntu
sudo apt-get update && sudo apt-get install -y xdotool imagemagick xvfb openbox
```

## Supported App Types & Limitations

`monkey-story` is currently designed primarily for **Watch Apps (`watch-app`)**. When building stories, your original `manifest.xml` is left untouched; instead, `.monkey-story/generated/manifest.xml` rewrites `<iq:application>` to `entry="MonkeyStoryApp"` and `type="watch-app"`.

- **Data Field / Watch Face / Widget / Audio Content Provider projects**
  - Isolated rendering functions (`:render`), `WatchUi.Drawable` subclasses (`:drawable`), and general `WatchUi.View` components (`:view`) often work out of the box for component previewing and multi-device visual testing.
  - However, these app types are **not fully supported**, and the following limitations apply:
    - `WatchUi.DataField` lifecycles such as `compute(info)` and field layout slots / obscurity flags are not emulated.
    - `WatchUi.WatchFace`-specific behaviors such as low-power mode, `onPartialUpdate()`, or watch-face-only APIs/complications may not work.
    - Memory limits and available permissions reflect `watch-app` rather than your production app type.
  - For Data Field or Watch Face projects, extract UI rendering into `:render` or `:drawable` functions and pass mock state through `:props`.

## 1. Install

Run in your Garmin project root:

```bash
npm install -D monkey-story
# or
pnpm add -D monkey-story
```

## 2. Configure `monkey.jungle` and `.gitignore`

Exclude stories from production app builds by adding the following to `monkey.jungle`:

```ini
base.excludeAnnotations = story
```

Add generated directories to `.gitignore`:

```gitignore
.monkey-story/
monkey-story-dist/
```

## 3. Create Your First Story

Create a `*.stories.mc` file under `source/`.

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

## 4. Run

```bash
# Preview in simulator with file watching
npx monkey-story dev

# Capture all target devices and open the HTML report
npx monkey-story capture --serve --open
```

> If no developer key is provided (`-y`, `GARMIN_KEY_PATH`, or `developerKey`), an ephemeral key is automatically generated at `.monkey-story/developer_key.der`.

## Next Steps

- [Writing Stories](./writing-stories.md)
- [Configuration](./configuration.md)
