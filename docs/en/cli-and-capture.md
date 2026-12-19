# CLI & Capture

[Back to top](./index.md) | [日本語](../ja/cli-and-capture.md)

## Commands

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

| Option                 | Description                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------ |
| `--devices <ids>`      | Comma-separated device IDs to capture (repeatable)                                         |
| `-d, --device <id>`    | Add a single target device ID                                                              |
| `-y, --key <path>`     | Path to Garmin developer key                                                               |
| `-o, --out <dir>`      | Output directory for the report                                                            |
| `--delay <ms>`         | Wait time after `ready` before advancing (default: `900`)                                  |
| `--settle <ms>`        | Wait time after render before emitting `ready` (default: `250`)                            |
| `--timeout <ms>`       | Max total wait time per device (defaults to stall detection)                               |
| `--sdk <dir>`          | Override Connect IQ SDK `bin` directory                                                    |
| `--capture-cmd <cmd>`  | Custom screenshot command (`{output}` expands to PNG path; `MONKEY_STORY_OUT` is also set) |
| `--no-start-simulator` | Do not auto-launch `connectiq`                                                             |
| `--serve`              | Serve the generated report over a local HTTP server                                        |
| `-p, --port <port>`    | Port for `--serve` (default: `4173`)                                                       |
| `--open`               | Open the generated report in your browser                                                  |
| `--display <mode>`     | Linux display mode: `auto`, `gui`, or `xvfb` (default: `auto`)                             |
| `--headless`           | Shorthand for `--display xvfb` (Linux headless capture)                                    |
| `--no-source`          | Omit `.stories.mc` source code from the HTML report                                        |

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
  - Close any running Connect IQ simulator instance before starting headless capture.
- **Containers**: Host OS sleep cannot be prevented from inside a container. Keep the host awake during long captures.

## Troubleshooting

- **Unsupported permission error on specific devices**: During compilation, monkey-story detects unsupported permission errors and automatically retries after removing those permissions from the generated `manifest.xml`.
- **Heavy stories captured mid-draw**: Increase wait time via `:capture => { :settleMs => 500 }` in `getMeta()` or the story, or pass `--settle` / `--delay`.
- **Flaky screenshots on animated stories**: Set `:capture => { :skip => true }` on animated stories and capture static state stories instead (see [Writing Stories](./writing-stories.md)).
