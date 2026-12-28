# CLI & Capture

[Back to top](./index.md) | [日本語](../ja/cli-and-capture.md)

## Commands

Global flags: `-v, --version` (show version), `-h, --help` (show help)

### `monkey-story dev`

Starts the simulator and watches stories, sources, resources, `manifest.xml`, and `.jungle` files for automatic rebuilds and relaunches.

```bash
npx monkey-story dev [-d <device>] [-y <key>]
```

#### Simulator / Watch Controls

| Input        | Action                                                           |
| ------------ | ---------------------------------------------------------------- |
| UP / DOWN    | Switch to previous / next story in the same folder               |
| SELECT / Tap | Toggle overlay (cycles background mode while overlay is visible) |
| MENU / Hold  | Cycle background mode (`DARK` -> `GUIDE` -> `LIGHT`)             |
| BACK         | Return to the story tree menu                                    |

---

### `monkey-story build`

Builds a standalone `.prg` file containing your stories. Copy it to `GARMIN/APPS/` on a watch to sideload.

```bash
npx monkey-story build [-d <device>] [-y <key>] [-o <output.prg>]
```

- Default output: `monkey-story-dist/monkey-story-<device>.prg`

---

### `monkey-story generate`

Generates only the files under `.monkey-story/generated/` (`StoryRegistry.mc`, `manifest.xml`, `monkey-story.jungle`, etc.) without compiling or launching the simulator.

```bash
npx monkey-story generate [-d <device>] [-y <key>]
```

---

### `monkey-story capture`

Renders stories sequentially per device, captures the simulator window, and writes an HTML report (`index.html`, `report.json`, and `images/`).

```bash
npx monkey-story capture [options]
```

#### Options

| Option                 | Description                                                                                           |
| ---------------------- | ----------------------------------------------------------------------------------------------------- |
| `--devices <ids>`      | Comma-separated device IDs to capture (repeatable)                                                    |
| `-d, --device <id>`    | Add a single target device ID                                                                         |
| `-y, --key <path>`     | Path to Garmin developer key                                                                          |
| `-o, --out <dir>`      | Output directory for the report                                                                       |
| `--delay <ms>`         | Wait time after `ready` before advancing (default: `900`)                                             |
| `--settle <ms>`        | Wait time after render before emitting `ready` (default: `250`)                                       |
| `--timeout <ms>`       | Max total wait time per device (defaults to stall detection)                                          |
| `--sdk <dir>`          | Override Connect IQ SDK `bin` directory                                                               |
| `--capture-cmd <cmd>`  | Custom screenshot command (`{output}` expands to PNG path; `MONKEY_STORY_OUT` is also set)            |
| `--no-start-simulator` | Do not stop, launch, or close the simulator automatically (use a manually managed simulator instance) |
| `--serve`              | Serve the generated report over a local HTTP server                                                   |
| `-p, --port <port>`    | Port for `--serve` (implies `--serve`; defaults to `4173` and falls back to a random port if omitted) |
| `--open`               | Open the generated report in your browser                                                             |
| `--display <mode>`     | Linux display mode: `auto`, `gui`, or `xvfb` (default: `auto`)                                        |
| `--headless`           | Shorthand for `--display xvfb` (Linux headless capture)                                               |
| `--no-source`          | Omit `.stories.mc` source code from the HTML report                                                   |
| `--keep-annotations`   | Preserve existing `annotations.json` in the report directory across capture runs                      |

#### Simulator Lifecycle & Exit Code

- **Clean restart & automatic shutdown**: Unless `--no-start-simulator` is passed, `capture` automatically stops any already-running Connect IQ simulator before launching a clean instance in the selected display mode (`gui` or `xvfb`), and shuts the simulator down once capture completes (before starting the `--serve` report server).
- **Exit code**: If any target device fails with `build_failed` or `runtime_failed`, the command still writes the report and exits with status code `1`.

---

### `monkey-story ai-context`

Prints or exports the bundled AI context reference (`llms-full.md`) matching the active `monkey-story` version. Useful when running via `npx` without a local `node_modules/monkey-story/` install.

```bash
npx monkey-story ai-context [-o <path>] [--path]
```

| Option             | Description                                                       |
| ------------------ | ----------------------------------------------------------------- |
| `-o, --out <path>` | Write `llms-full.md` to the specified file path instead of stdout |
| `--path`           | Print the resolved absolute path of the bundled `llms-full.md`    |

---

### `monkey-story schema`

Prints or exports the bundled JSON Schemas (`monkey-story.schema.json` or `annotations.schema.json`). Running without a schema name lists all available targets.

```bash
npx monkey-story schema [config|annotations] [-o <path>] [--path]
```

| Target        | Bundled File               |
| ------------- | -------------------------- |
| `config`      | `monkey-story.schema.json` |
| `annotations` | `annotations.schema.json`  |

| Option             | Description                                                        |
| ------------------ | ------------------------------------------------------------------ |
| `-o, --out <path>` | Write the schema JSON to the specified file path instead of stdout |
| `--path`           | Print the resolved absolute path of the bundled schema file        |

## HTML Report Features

The generated report (`index.html`) includes:

- **Multi-device comparison**: Browse the story tree and inspect screenshots across all captured devices in a responsive layout for desktop and mobile.
- **Skipped & error story visualization**: Stories skipped via `:capture => { :skip => true }` or `:devices` / `:excludeDevices`, as well as stories that threw runtime errors during capture, are recorded in `report.json` and surfaced with their status, reason, and error details in the report UI.
- **Source code viewer**: Unless `--no-source` is set, `.stories.mc` files are embedded with line highlighting, "Jump to source" navigation, vertical panel resizing, and a maximize toggle.
- **External annotations & visual comparison**: Optionally loads `annotations.json` (auto-fetched over HTTP or loaded via file picker / drag-and-drop) to display review summaries, severity badges, filters, Before / After / Split / Diff image comparisons, SVG region overlays, and clickable `codeLocation` jumps to the embedded source panel (see [Annotations & AI / VRT Integration](./annotations-and-ai.md)).

## Platform Notes

### Windows

No extra dependencies are required. Keep the simulator window unminimized during capture. System sleep is prevented automatically while capturing.

### macOS

Grant **Screen Recording** permission to your terminal or IDE on first run (System Settings -> Privacy & Security).

### Linux / WSLg / Docker

- Requires `xdotool` and `imagemagick`.
- **Headless mode (`--headless` / `--display xvfb`)**:
  - Launches the simulator inside Xvfb so screen locks and focus changes do not interrupt captures. Recommended when capturing many devices on WSLg.
  - Install `xvfb` (and optionally `openbox`).
  - Any existing simulator instance is automatically stopped and restarted inside Xvfb unless `--no-start-simulator` is passed.
- **Containers**: Host OS sleep cannot be prevented from inside a container. Keep the host awake during long captures.

## Troubleshooting

- **Unsupported permission error on specific devices**: During compilation, monkey-story detects unsupported permission errors and automatically retries after removing those permissions from the generated `manifest.xml`.
- **Heavy stories captured mid-draw**: Increase wait time via `:capture => { :settleMs => 500 }` in `getMeta()` or the story, or pass `--settle` / `--delay`.
- **Flaky screenshots on animated stories**: Set `:capture => { :skip => true }` on animated stories and capture static state stories instead (see [Writing Stories](./writing-stories.md)).
- **Data Field / Watch Face code fails to build or run**: Because the runner executes as a `watch-app`, code directly tied to `DataField` or `WatchFace` lifecycles/APIs may not work. Extract the rendering logic and preview it with `:render` / `:drawable` and mock `:props`.
