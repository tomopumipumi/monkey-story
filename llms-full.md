# monkey-story AI Context Reference

Complete specification and reference for AI agents working with `monkey-story` (a component preview runner, multi-device screenshot capture tool, and static HTML report viewer for Garmin Connect IQ / Monkey C).

---

## 1. Authoring Stories (`*.stories.mc`)

`monkey-story` discovers story files via `stories` globs (default: `source/**/*.stories.mc`).

### Module Structure

- Define a `(:story)`-annotated Monkey C `module` with a **project-wide unique module name**.
- Each `*.stories.mc` file must have at most one `(:story)` module containing `function getStories()`.
- `getMeta()` is optional; `getStories()` is required.
- Static parser note: `getMeta()` should return a dictionary literal (`return { :title => "..." }`) for `:title` extraction, and `getStories()` should return an array literal of dictionary literals (`return [ { ... }, ... ]`).
- Production build exclusion: add `base.excludeAnnotations = story` in the project's `monkey.jungle`. `monkey-story` automatically strips `story` from `excludeAnnotations` in its generated `monkey-story.jungle`.

### `getMeta()` Keys (Optional)

| Key               | Type                        | Description                                                                                                          |
| ----------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `:title`          | `String`                    | Explicit folder/hierarchy path (e.g. `"Components/TodoCard"`). If omitted, derived from file path via `autoTitle`.   |
| `:beforeRender`   | `Method(dc as Graphics.Dc)` | Hook invoked before rendering each `:render` / `:drawable` story in this module.                                     |
| `:devices`        | `Array<String>`             | Allowed device IDs for capture (`*` wildcards supported, case-insensitive).                                          |
| `:excludeDevices` | `Array<String>`             | Excluded device IDs for capture (`*` wildcards supported, case-insensitive).                                         |
| `:capture`        | `Dictionary`                | Default capture options for stories in this module: `{ :skip => Boolean, :settleMs => Number, :delayMs => Number }`. |

### `getStories()` Item Keys

Each dictionary in the returned array represents one story:

| Key               | Type                | Description                                                                                                                      |
| ----------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `:name`           | `String`            | Display label (defaults to `"Story <i>"` if omitted).                                                                            |
| `:render`         | `Method`            | **Entry (exclusive)**: `fn(dc as Graphics.Dc)` or `fn(dc as Graphics.Dc, props)` when `:props` key is present.                   |
| `:drawable`       | `Method`            | **Entry (exclusive)**: `fn()` or `fn(props)` returning a `WatchUi.Drawable`.                                                     |
| `:view`           | `Method`            | **Entry (exclusive)**: `fn()` or `fn(props)` returning `WatchUi.Views` or `[WatchUi.Views, WatchUi.InputDelegates]`.             |
| `:props`          | `Object?`           | Arbitrary value passed to the entry function. Presence of the `:props` key determines whether the argument is passed.            |
| `:beforeRender`   | `Method?`           | Overrides `getMeta().:beforeRender` (`null` disables inherited hook).                                                            |
| `:setup`          | `Method`            | Lifecycle hook called before activating the story (no arguments).                                                                |
| `:teardown`       | `Method`            | Lifecycle hook called when leaving the story (no arguments).                                                                     |
| `:animate`        | `Boolean \| Number` | Interactive preview (`dev`/`build`) redraw interval in ms (`true` = `100`, minimum `50`). Not used in `capture`.                 |
| `:devices`        | `Array<String>?`    | Overrides `getMeta().:devices`.                                                                                                  |
| `:excludeDevices` | `Array<String>?`    | Overrides `getMeta().:excludeDevices`.                                                                                           |
| `:capture`        | `Dictionary?`       | Overrides `getMeta().:capture` (`:skip`, `:settleMs` min `50`, `:delayMs` min `200`). Pass `null` to clear inherited `:capture`. |

Validation rule: every story dictionary **must specify exactly one** of `:view`, `:render`, or `:drawable`.

### Minimal Example

```mc
import Toybox.Graphics;
import Toybox.Lang;

(:story)
module BadgeStories {
    function getMeta() as Dictionary {
        return {
            :title => "Components/Badge",
            :excludeDevices => ["fr45*"],
        };
    }

    function getStories() as Array {
        return [
            {
                :name => "Primary",
                :props => { :label => "OK" },
                :render => method(:renderBadge),
            },
        ];
    }

    function renderBadge(dc as Graphics.Dc, props as Dictionary) as Void {
        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_BLACK);
        dc.clear();
        dc.drawText(
            dc.getWidth() / 2,
            dc.getHeight() / 2,
            Graphics.FONT_SMALL,
            props[:label] as String,
            Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER
        );
    }
}
```

---

## 2. Configuration (`monkey-story.config.json`)

Optional JSON file in `<projectRoot>/monkey-story.config.json`.

| Key                             | Type                                                   | Default                                                | Description                                                                            |
| ------------------------------- | ------------------------------------------------------ | ------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `stories`                       | `Array<string \| { directory, files?, titlePrefix? }>` | `["source/**/*.stories.mc"]`                           | Story search globs or directory entries (`files` defaults to `**/*.stories.mc`).       |
| `device`                        | `string`                                               | First `<iq:product>` in `manifest.xml`, else `"venu3"` | Default device for `dev` / `build` / `generate`.                                       |
| `developerKey`                  | `string`                                               | Auto-generated ephemeral key                           | Path to Garmin developer key (`.der`).                                                 |
| `manifestPath`                  | `string`                                               | `"manifest.xml"`                                       | Path to project `manifest.xml`.                                                        |
| `junglePaths`                   | `string[]`                                             | `["monkey.jungle"]` if present, else `[]`              | Jungle files inherited and rewritten into `monkey-story.jungle`.                       |
| `sourcePaths`                   | `string[]`                                             | From jungle `base.sourcePath`, else `["source"]`       | Watched/compiled source directories.                                                   |
| `resourcePaths`                 | `string[]`                                             | From jungle `base.resourcePath`, else `["resources"]`  | Watched/compiled resource directories.                                                 |
| `outDir`                        | `string`                                               | `".monkey-story"`                                      | Working directory for generated runner, PRGs, ephemeral key, and default report.       |
| `collapseSingleChildFolders`    | `boolean`                                              | `false`                                                | Collapses single-child folder chains into `"A/B"`.                                     |
| `autoTitle.dedupeDirectoryName` | `boolean`                                              | `true`                                                 | Deduplicates `Foo/Foo.stories.mc` and `Foo/index.stories.mc` to `Foo`.                 |
| `autoTitle.segmentFormat`       | `"as-is" \| "capitalize"`                              | `"as-is"`                                              | Title segment formatting when `:title` is omitted.                                     |
| `typecheckLevel`                | `0 \| 1 \| 2 \| 3`                                     | From jungle `project.typecheck`, else `1`              | Monkey C compiler typecheck level (`0`=off, `1`=gradual, `2`=informative, `3`=strict). |
| `excludeAnnotations`            | `string[]`                                             | `[]`                                                   | Additional `base.excludeAnnotations` appended (`"story"` is always filtered out).      |
| `capture.devices`               | `string[]`                                             | All `<iq:product>` in `manifest.xml`                   | Target device IDs for `capture`.                                                       |
| `capture.display`               | `"auto" \| "gui" \| "xvfb"`                            | `"auto"`                                               | Linux display mode (`auto` uses `DISPLAY` if set, otherwise Xvfb).                     |
| `capture.delayMs`               | `number`                                               | `900`                                                  | Wait time after `[monkey-story:ready]` before advancing.                               |
| `capture.settleMs`              | `number`                                               | `250`                                                  | Wait time after render before emitting `[monkey-story:ready]`.                         |
| `capture.timeoutMs`             | `number`                                               | Unset (stall detection)                                | Optional max total wait per device in ms.                                              |
| `capture.reportDir`             | `string`                                               | `"<outDir>/report"`                                    | Output directory for HTML report, `report.json`, and `images/`.                        |
| `capture.includeSource`         | `boolean`                                              | `true`                                                 | Embeds `.stories.mc` source text and line ranges in `report.json`.                     |
| `capture.keepAnnotations`       | `boolean`                                              | `false`                                                | Preserve `<reportDir>/annotations.json` across capture runs.                           |

### Precedence & Environment Variables

- **SDK bin directory**: `--sdk` > `GARMIN_SDK_BIN` > `CONNECTIQ_SDK_BIN` > `CIQ_SDK_BIN` > Garmin `current-sdk.cfg`
- **Single target device (`dev`/`build`)**: `-d/--device` > `config.device` > `GARMIN_DEVICE` > first `manifest.xml` product > `"venu3"`
- **Capture devices (`capture`)**: `--devices` / `-d` > `config.capture.devices` > all `manifest.xml` `<iq:product>` entries
- **Developer key**: `-y/--key` > `config.developerKey` > `GARMIN_KEY_PATH` > auto-generated `<outDir>/developer_key.der` (RSA-4096)
- **Report directory (`capture`)**: `-o/--out` > `config.capture.reportDir` > `<outDir>/report`

---

## 3. CLI Commands

| Command                      | Purpose                                                                                                | Key Options                                                                                                                                                                                                                                                                          |
| ---------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `monkey-story dev`           | Generate runner, compile, launch Connect IQ simulator, and watch for changes                           | `-d/--device`, `-y/--key`                                                                                                                                                                                                                                                            |
| `monkey-story build`         | Build standalone `.prg` for watch sideloading (default: `monkey-story-dist/monkey-story-<device>.prg`) | `-d/--device`, `-y/--key`, `-o/--out`                                                                                                                                                                                                                                                |
| `monkey-story generate`      | Generate `<outDir>/generated/` files without compiling                                                 | `-d/--device`, `-y/--key`                                                                                                                                                                                                                                                            |
| `monkey-story capture`       | Build & run automated capture across devices, generate `report.json` and `index.html`                  | `--devices <ids>` (repeatable/comma-separated), `-d`, `-y`, `-o/--out`, `--delay`, `--settle`, `--timeout`, `--sdk`, `--capture-cmd`, `--no-start-simulator`, `--display <auto \| gui \| xvfb>`, `--headless`, `--no-source`, `--keep-annotations`, `--serve`, `-p/--port`, `--open` |
| `monkey-story ai-context`    | Print or export bundled `llms-full.md` matching the active package version                             | `-o/--out <path>`, `--path`                                                                                                                                                                                                                                                          |
| `monkey-story schema [name]` | Print or export bundled JSON Schema (`config` \| `annotations`; omit name to list)                     | `-o/--out <path>`, `--path`                                                                                                                                                                                                                                                          |

Runtime behaviors to know:

- **Unsupported permissions auto-retry**: During `monkeyc`, if a device rejects an `<iq:uses-permission>`, `monkey-story` retries up to 5 times with that permission removed from a temporary manifest.
- **Manifest product injection**: Requested devices not listed in `manifest.xml` are automatically added to the generated `<outDir>/generated/manifest.xml`.
- **Simulator port**: Connect IQ simulator listens on TCP ports `1234..1238` (`1234` must be free when auto-starting).
- **Exit code**: `monkey-story capture` exits with code `1` if any device has `status !== "ok"` (`build_failed` or `runtime_failed`).

---

## 4. Output Directory Layout

```text
<projectRoot>/
├── monkey-story.config.json          # Optional config
├── monkey-story-dist/
│   └── monkey-story-<device>.prg     # Default `monkey-story build` output
└── <outDir>/                         # Default: .monkey-story/
    ├── developer_key.der             # Auto-generated signing key (if none configured)
    ├── bin/                          # `dev` mode compiled .prg
    ├── capture-prgs/                 # `capture` mode per-device <deviceId>.prg
    ├── generated/                    # Auto-generated Monkey C runner, manifest.xml, monkey-story.jungle
    └── report/                       # Default <reportDir> (overridden by capture.reportDir or --out)
        ├── index.html                # Self-contained report viewer SPA (report data inlined)
        ├── report.json               # Machine-readable capture metadata (CaptureReportData)
        ├── images/
        │   └── <deviceId>/
        │       └── <000-slug>.png    # Captured screenshots (wiped & recreated every capture)
        ├── annotations.json          # Optional external VRT/AI/QA feedback (loaded by index.html)
        └── <external-assets>/        # Optional user/VRT files (e.g. vrt/diff/...); preserved across captures
```

Cleanup rules on `monkey-story capture`:

- `<reportDir>/images/` is deleted and recreated on every run.
- `<reportDir>/index.html` and `<reportDir>/report.json` are overwritten.
- `<reportDir>/annotations.json` is deleted by default; preserved when `--keep-annotations` or `capture.keepAnnotations: true` is set.
- Other files/folders inside `<reportDir>` (e.g. `vrt/`) are **not** deleted.

---

## 5. `report.json` Schema (`CaptureReportData`)

Read `<reportDir>/report.json` first before inspecting any image files.

```ts
interface CaptureReportData {
	generatedAt: string; // ISO 8601
	projectName: string;
	stories: Array<{
		id: string; // "<folderPath>::<label>", or "<label>" if folderPath is empty
		folderPath: string; // e.g. "Components/TodoCard"
		label: string; // Story :name
		order: number; // 0-based capture order
		source?: {
			filePath: string; // POSIX path relative to project root
			startLine?: number; // 1-based inclusive
			endLine?: number; // 1-based inclusive
		};
	}>;
	devices: Array<{
		deviceId: string;
		status: "ok" | "build_failed" | "runtime_failed";
		error?: string; // Present when status !== "ok"
		images: Record<string, string>; // storyId -> path relative to <reportDir> (e.g. "images/fr745/000-....png")
		skipped?: Record<string, string>; // storyId -> skip reason (e.g. "capture.skip", "not in :devices", "excluded by :excludeDevices")
		errors?: Record<string, string>; // storyId -> per-story runtime exception message
	}>;
	sources?: Record<string, string>; // filePath -> full .stories.mc source text (omitted when includeSource is false)
}
```

Important: `stories[].id` uses `::` between `folderPath` and `label` (e.g. `"Components/TodoCard::Active High"`), **not** `/`.

---

## 6. `annotations.json` Contract

External tools (VRT scripts, AI reviewers, QA notes) attach structured feedback to a report by writing `<reportDir>/annotations.json`.

- **JSON Schema**: `./annotations.schema.json` (in installed package: `node_modules/monkey-story/annotations.schema.json`)
- **Required root fields**: `"version": 1`, `"annotations": []`
- **Optional root fields**: `"$schema"`, `"generatedAt"`, `"summary"`, `"sources"`

### Target Scoping (`annotations[].target`)

- `{}` — report-level note (shown in summary banner)
- `{ "storyId": "<exact stories[].id>" }` — applies to all devices for that story
- `{ "storyId": "<exact stories[].id>", "device": "<exact devices[].deviceId>" }` — applies to a specific story + device card

### Field Conventions & Constraints

- `severity`: `"error" | "warn" | "info" | "pass"`
- `source`: producer key (e.g. `"vrt"`, `"ai"`, `"human"`), optionally described in root `sources[key]`. When updating an existing `annotations.json`, preserve annotations belonging to other `source` keys unless instructed otherwise.
- `label`: short scannable badge text; `message`: concise 1-line summary; `details`: Markdown (paragraphs, bullet lists, inline `code`, `**bold**`, links, fenced code blocks).
- `images` (`before`, `diff`, `overlay`, `extra[]`): must be paths **relative to `<reportDir>`** and **inside `<reportDir>`** (paths escaping `<reportDir>` via `..` are rejected by `monkey-story capture --serve`).
- `regions`: optional visual highlights (`rect` | `circle` | `point`) with `units: "px" | "ratio"` (`0..1` ratio recommended when exact pixel coordinates are uncertain).
- `codeLocation`: `{ "file", "line", "endLine?", "column?" }` (1-based). Match `file` to keys in `report.json`'s `sources`.

### How the Viewer (`index.html`) Renders Annotation Fields

When generating `annotations.json`, populate optional fields whenever the data is available so the viewer's interactive features activate:

- `images.diff` — adds a **Diff** tab in Single Device view (use relative path inside `<reportDir>`, e.g. `"vrt/diff/fr745/000-....png"`).
- `images.before` — adds **Before** and **Split** (before/after slider) tabs in Single Device view. If baseline images live outside `<reportDir>` (e.g. another report folder), copy only the referenced baseline images into `<reportDir>/vrt/before/<device>/<file>.png` so they can be served over HTTP.
- `images.overlay` / `images.extra[]` — adds extra image tabs in Single Device view.
- `regions[]` — draws interactive SVG overlays (`rect` / `circle` / `point`) on top of the screenshot with hover labels (`units: "ratio"` from `0` to `1` is recommended when exact pixel coordinates are uncertain).
- `codeLocation` — renders a clickable link that opens the embedded `.stories.mc` source panel and scrolls to the target line range.

### Minimal Annotation Example (with VRT & Overlay)

```json
{
	"id": "ai-fr745-000",
	"source": "ai",
	"target": {
		"storyId": "Components/TodoCard::Active High Priority",
		"device": "fr745"
	},
	"severity": "error",
	"label": "Title text overflows card frame",
	"message": "Increased font size causes the title to clip past the right edge.",
	"details": "Reduce the title font from `FONT_MEDIUM` to `FONT_TINY` or truncate with `StoryTheme.truncateText`.",
	"tags": ["layout", "overflow"],
	"images": {
		"before": "vrt/before/fr745/000-components-todocard-active-high-priority.png",
		"diff": "vrt/diff/fr745/000-components-todocard-active-high-priority.png"
	},
	"regions": [
		{
			"shape": "rect",
			"units": "ratio",
			"x": 0.15,
			"y": 0.35,
			"width": 0.7,
			"height": 0.2,
			"label": "Text overflow"
		}
	],
	"codeLocation": {
		"file": "source/components/TodoCard.stories.mc",
		"line": 12,
		"endLine": 18
	}
}
```

### Viewer (`index.html`) Loading Behavior

- Over HTTP (e.g. `monkey-story capture --serve`), `index.html` automatically fetches `./annotations.json` on startup (silently ignoring `404`).
- Over `file://`, browsers block automatic `fetch`; load `annotations.json` via the toolbar button or drag-and-drop onto the page.
