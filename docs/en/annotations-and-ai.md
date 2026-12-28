# Annotations & AI / VRT Integration

[Back to top](./index.md) | [日本語](../ja/annotations-and-ai.md)

`monkey-story` does not bundle a specific visual regression testing (VRT) engine or AI model. Instead, it provides a standard JSON Schema (`annotations.schema.json`), report viewer integration, and an AI context reference (`llms-full.md`) so you can plug in your preferred VRT tools, CI scripts, or AI coding agents.

## How It Works

Place an `annotations.json` file in your report directory alongside `index.html` and `report.json`:

```text
.monkey-story/report/
├── index.html
├── report.json
├── images/
│   └── <deviceId>/<000-slug>.png
├── annotations.json      # Optional external feedback (VRT, AI, QA notes)
└── vrt/                  # Optional comparison images (preserved across captures)
    ├── before/
    └── diff/
```

### Loading Behavior

- **Over HTTP** (e.g. `monkey-story capture --serve`, static hosting): `index.html` automatically fetches `./annotations.json` on startup and silently ignores `404` when absent.
- **Over `file://`**: Browsers restrict automatic `fetch` for local files. Load `annotations.json` using the toolbar **Annotations** button or by dragging and dropping the file onto the report page.

### Cleanup Across Capture Runs

When re-running `monkey-story capture`:

- `images/` is cleared and regenerated; `index.html` and `report.json` are overwritten.
- `annotations.json` is **removed by default** to avoid mismatching outdated feedback with newly captured screenshots.
- Pass `--keep-annotations` (or set `capture.keepAnnotations: true` in `monkey-story.config.json`) to preserve `annotations.json`.
- Any other files or folders placed in the report directory (such as `vrt/`) are **never deleted** by `capture`.

## Schema & TypeScript Types

The package ships `annotations.schema.json` (v1) and exports the matching TypeScript types (`AnnotationsDocument`, `ReportAnnotation`, `CaptureReportData`, etc.):

```ts
import type { AnnotationsDocument } from "monkey-story";
```

### Minimal Example

```json
{
	"$schema": "[https://unpkg.com/monkey-story/annotations.schema.json](https://unpkg.com/monkey-story/annotations.schema.json)",
	"version": 1,
	"generatedAt": "2026-12-28T12:00:00Z",
	"summary": {
		"title": "PR #42 Visual Review",
		"status": "warn",
		"description": "Pixel diff and AI layout checks against main.",
		"baseline": { "label": "main", "branch": "main", "commit": "a1b2c3d" },
		"metrics": [
			{ "label": "Changed", "value": 2, "tone": "warn" },
			{ "label": "Max Diff", "value": 4.82, "unit": "%", "tone": "warn" }
		]
	},
	"sources": {
		"vrt": { "label": "VRT", "kind": "vrt" },
		"ai": { "label": "AI Reviewer", "kind": "ai", "model": "gemini-2.5-pro" }
	},
	"annotations": [
		{
			"id": "ai-fr745-000",
			"source": "ai",
			"target": {
				"storyId": "Components/TodoCard::Active High Priority",
				"device": "fr745"
			},
			"severity": "error",
			"label": "Title text overflows card frame",
			"message": "Increased font size clips past the right edge.",
			"details": "Reduce font size or truncate using `StoryTheme.truncateText`.",
			"tags": ["layout", "overflow"],
			"metrics": [
				{ "label": "Diff", "value": 4.82, "unit": "%", "tone": "warn" }
			],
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
	]
}
```

### Target Scoping (`annotations[].target`)

| `target`                                                  | Scope                                               |
| --------------------------------------------------------- | --------------------------------------------------- |
| `{}`                                                      | Report-level note (shown inside the summary banner) |
| `{ "storyId": "<stories[].id>" }`                         | Applies to all devices for that story               |
| `{ "storyId": "<stories[].id>", "device": "<deviceId>" }` | Applies to a specific story + device card           |

> Note: `storyId` uses `::` between `folderPath` and `label` (e.g. `"Components/TodoCard::Active High"`), matching `stories[].id` in `report.json`.

## Report UI Features

When `annotations.json` is loaded, the HTML report activates:

- **Summary banner**: Collapsible report-level header with status badge, baseline metadata, metrics, links, and report-level notes.
- **Badges & filtering**: Severity indicators (`error` / `warn` / `info` / `pass`) on the story tree and device cards, plus sidebar filters for **Annotated only**, **Severity**, **Source**, and **Tag**.
- **Detail cards**: Displays Markdown `details`, metrics, tags, links, and clickable device pills.
- **Comparison view (Single Device)**:
  - `images.before` enables **Before** and **Split** (interactive slider) tabs.
  - `images.diff`, `images.overlay`, and `images.extra[]` add corresponding image tabs.
  - All relative image paths are resolved from the report root (`index.html` directory) and must stay inside it.
- **SVG region overlays**: Renders `regions` (`rect`, `circle`, or `point` in `px` or `ratio` `0..1`) over screenshots with hover labels and a visibility toggle.
- **Source line jump**: Clicking `codeLocation` opens the embedded `.stories.mc` source panel and scrolls to the target line range.

## Using with VRT Tools & AI Agents (`llms-full.md`)

`monkey-story` bundles `llms-full.md` (an AI context reference covering story authoring, configuration, CLI commands, `report.json`, and `annotations.json`) and `annotations.schema.json` in the npm package.

### Retrieving the Context & Schema

- **Installed in `devDependencies`**: reference `node_modules/monkey-story/llms-full.md` and `node_modules/monkey-story/annotations.schema.json` directly.
- **Running via `npx` (no local `node_modules`)**: use the built-in CLI commands so the files always match the active version:

  ```bash
  npx monkey-story ai-context
  npx monkey-story schema annotations
  # Or export to files:
  npx monkey-story ai-context -o .monkey-story/llms-full.md
  npx monkey-story schema annotations -o .monkey-story/annotations.schema.json
  ```

- **Via CDN**: `https://unpkg.com/monkey-story/llms-full.md` and `https://unpkg.com/monkey-story/annotations.schema.json`.

### Recommended VRT -> AI Workflow

To keep AI token usage low on multi-device projects, filter unchanged screenshots locally with a VRT tool first and pass only the changed items to an AI agent:

1. Compare two capture reports with any VRT tool (for example, `reg-cli`; use forward slashes `/` on Windows as well):

   ```bash
   npx reg-cli \
     .monkey-story-after/report/images \
     .monkey-story-before/report/images \
     .monkey-story-after/report/vrt/diff \
     -J .monkey-story-after/report/vrt/reg.json
   ```

2. Point your AI agent to `llms-full.md`, `annotations.schema.json`, and the VRT output:

   ```text
   Run `npx monkey-story ai-context` and `npx monkey-story schema annotations` first (or read them from node_modules/monkey-story/).
   Then inspect only the failedItems in .monkey-story-after/report/vrt/reg.json (limit to fr745) and write .monkey-story-after/report/annotations.json with images.diff, regions, and codeLocation.
   ```

3. Open the report over HTTP (`npx monkey-story capture --serve` or any static server) to inspect the annotations, diff tabs, and region overlays.

> Tip: If you use `AGENTS.md`, `GEMINI.md`, or `CLAUDE.md` in your app repository, add a one-line reference pointing to `node_modules/monkey-story/llms-full.md` (or `npx monkey-story ai-context`) so your agent loads `monkey-story` conventions automatically.

## Related

- [CLI & Capture](./cli-and-capture.md)
- [Configuration](./configuration.md)
