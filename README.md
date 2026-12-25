# monkey-story

A UI component preview tool for Garmin Connect IQ (Monkey C).
Preview individual components directly in the Connect IQ simulator.

<img src="https://github.com/user-attachments/assets/9256dc60-8d73-454a-8c0f-04911528b65e" style="width: 500px; height: auto;">
<img src="https://github.com/user-attachments/assets/11caf278-52f0-4863-b282-db81d69ebd44" style="width: 500px; height: auto;">

<img src="https://github.com/user-attachments/assets/dc27a3a3-8889-4504-95d1-3626579fca51" style="width: 700px; height: auto;">
<img src="https://github.com/user-attachments/assets/b6016917-6235-4242-9200-8560b3dadd6d" style="width: 700px; height: auto;">

In addition to viewing stories in the simulator, it supports generating static HTML reports.
Here is a live report generated from the stories of my Garmin app (YAMAKAGE):

<img src="https://github.com/user-attachments/assets/aa3d4201-80fc-4e0d-8b6b-a15f9a2a3180" style="width: 700px; height: auto;">
<img src="https://github.com/user-attachments/assets/ecddb7eb-a7a5-41a8-b2f0-1d995ae048dd" style="width: 700px; height: auto;">

- **[YAMAKAGE Capture Report Demo](https://4567adfc.monkey-story-yamakage.pages.dev)**
- **[YAMAKAGE (GitHub Repository)](https://github.com/tomopumipumi/yamakage/tree/main/yamakage-watch-app)**

---

## Features

- **Simulator Preview**: Watches for file changes, rebuilds automatically, and lets you switch between components and screens.
- **Multi-Device Automated Capture**: Captures all stories for each target device in `manifest.xml` and generates a comparison HTML report.
- **Device Build**: Builds your stories into a standalone `.prg` file that can be sideloaded onto a Garmin watch.
- **Zero Production Impact**: Stories are isolated with the `(:story)` annotation and excluded from standard app builds.

---

## Requirements

- Node.js 20 or later
- Garmin Connect IQ SDK (`monkeyc`, `monkeydo`, and `connectiq` available)
- For running `capture` on Linux: `xdotool` and `imagemagick` (`xvfb` for `--headless` mode)

---

## Quick Start

### 1. Install

```bash
npm install -D monkey-story
```

### 2. Configure `monkey.jungle`

Exclude stories from regular app builds by adding the following line to `monkey.jungle`:

```ini
base.excludeAnnotations = story
```

### 3. Create a Story File

If your UI is rendered with stateless pure functions like the example below, setting up a story is straightforward:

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

Create a `*.stories.mc` file under `source/`:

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

In addition to render functions, `monkey-story` also supports factory functions returning `WatchUi.Drawable` instances and standard `WatchUi.View` classes.

### 4. Run

```bash
# Start the simulator and watch for changes
npx monkey-story dev

# Capture all target devices and open the HTML report in your browser
npx monkey-story capture --serve --open
```

> If no developer key is specified (`-y` or `GARMIN_KEY_PATH`), an ephemeral signing key is automatically generated inside `.monkey-story/`.

---

## Configuration (Optional)

Place a `monkey-story.config.json` file in your project root to set story discovery paths and target devices.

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

## Commands

| Command                 | Description                                                                     |
| ----------------------- | ------------------------------------------------------------------------------- |
| `monkey-story dev`      | Start the simulator, watch for file changes, and rebuild/relaunch automatically |
| `monkey-story capture`  | Capture stories across multiple devices and output an HTML report               |
| `monkey-story build`    | Build a `.prg` file for sideloading onto a watch                                |
| `monkey-story generate` | Output generated files under `.monkey-story/` only                              |

Run `npx monkey-story --help` to see all available options.

---

## Documentation

See the documentation site for configuration details, `getMeta()` options, and headless capture setup.

- **[Documentation](https://tomopumipumi.github.io/monkey-story/)**

## License

MIT
