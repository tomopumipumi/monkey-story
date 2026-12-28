# Configuration

[Back to top](./index.md) | [日本語](../ja/configuration.md)

Place `monkey-story.config.json` in your project root to customize behavior. Without it, defaults are resolved automatically from `monkey.jungle` and `manifest.xml`.

## Example

```json
{
	"$schema": "https://unpkg.com/monkey-story/monkey-story.schema.json",
	"stories": ["source/**/*.stories.mc"],
	"device": "fr265",
	"manifestPath": "manifest.xml",
	"junglePaths": ["monkey.jungle"],
	"typecheckLevel": 3,
	"capture": {
		"devices": ["fr265", "venu3", "fenix7"],
		"display": "auto",
		"delayMs": 900,
		"settleMs": 250,
		"reportDir": ".monkey-story/report",
		"includeSource": true,
		"keepAnnotations": false
	}
}
```

## Root Options

| Key                          | Type                   | Default                          | Description                                                         |
| ---------------------------- | ---------------------- | -------------------------------- | ------------------------------------------------------------------- |
| `$schema`                    | `string`               | —                                | JSON Schema URL for editor autocompletion                           |
| `stories`                    | `(string \| object)[]` | `["source/**/*.stories.mc"]`     | Story discovery patterns (see below)                                |
| `device`                     | `string`               | Auto                             | Default device ID for `dev` and `build`                             |
| `developerKey`               | `string`               | Auto                             | Path to the Garmin developer key (`.der`)                           |
| `manifestPath`               | `string`               | `"manifest.xml"`                 | Path to the app `manifest.xml`                                      |
| `junglePaths`                | `string[]`             | `["monkey.jungle"]`              | Paths to `.jungle` files (multiple supported)                       |
| `sourcePaths`                | `string[]`             | From `.jungle` / `["source"]`    | Explicit source directories                                         |
| `resourcePaths`              | `string[]`             | From `.jungle` / `["resources"]` | Explicit resource directories                                       |
| `outDir`                     | `string`               | `".monkey-story"`                | Directory for generated artifacts                                   |
| `collapseSingleChildFolders` | `boolean`              | `false`                          | Collapse single-child folders into `"A/B"`                          |
| `autoTitle`                  | `object`               | See below                        | Auto-title rules when `getMeta()` omits `:title`                    |
| `typecheckLevel`             | `0 \| 1 \| 2 \| 3`     | From `.jungle` / `1`             | Typecheck level passed to `monkeyc -l`                              |
| `excludeAnnotations`         | `string[]`             | `[]`                             | Annotations to exclude during story builds (`story` is always kept) |
| `capture`                    | `object`               | See below                        | Default options for `monkey-story capture`                          |

> Your original `manifest.xml` is never modified. At build time, `<outDir>/generated/manifest.xml` is generated with `entry="MonkeyStoryApp"`, `type="watch-app"`, and any additional target devices merged in.

### Object Form for `stories`

Use objects to attach a `titlePrefix` per directory:

```json
{
	"stories": [
		{
			"directory": "source/components",
			"files": "**/*.stories.mc",
			"titlePrefix": "UI"
		}
	]
}
```

### `autoTitle`

- `dedupeDirectoryName` (`boolean`, default: `true`): Deduplicates `Button/Button.stories.mc` and `Button/index.stories.mc` into `Button`.
- `segmentFormat` (`"as-is" | "capitalize"`, default: `"as-is"`): Capitalizes the first letter of each path segment when set to `"capitalize"`.

## `capture` Options

| Key               | Type                        | Default                        | Description                                                                                                        |
| ----------------- | --------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `devices`         | `string[]`                  | All products in `manifest.xml` | Target device IDs to capture                                                                                       |
| `display`         | `"auto" \| "gui" \| "xvfb"` | `"auto"`                       | Display mode on Linux                                                                                              |
| `delayMs`         | `number`                    | `900`                          | Wait time (ms) after `ready` before advancing                                                                      |
| `settleMs`        | `number`                    | `250`                          | Wait time (ms) after render before emitting `ready`                                                                |
| `timeoutMs`       | `number`                    | Unset (stall detection)        | Optional max total wait time (ms) per device                                                                       |
| `reportDir`       | `string`                    | `"<outDir>/report"`            | Output directory for the HTML report and images                                                                    |
| `includeSource`   | `boolean`                   | `true`                         | Embed `.stories.mc` source code into the HTML report                                                               |
| `keepAnnotations` | `boolean`                   | `false`                        | Preserve existing `annotations.json` in `reportDir` across capture runs (default removes stale `annotations.json`) |

## Resolution Priority

### Target Device (`dev` / `build`)

1. CLI flag `-d` / `--device`
2. `device` in `monkey-story.config.json`
3. Environment variable `GARMIN_DEVICE`
4. First `<iq:product>` in `manifest.xml`
5. `"venu3"`

### Target Devices (`capture`)

1. CLI flags `--devices` / `-d`
2. `capture.devices` in `monkey-story.config.json`
3. All `<iq:product>` entries in `manifest.xml`

> Devices not listed in your original `manifest.xml` are automatically merged into the generated manifest for building.

### Developer Key

1. CLI flag `-y` / `--key`
2. `developerKey` in `monkey-story.config.json`
3. Environment variable `GARMIN_KEY_PATH`
4. `<outDir>/developer_key.der` (auto-generated RSA 4096-bit key if missing)

## Related

- [Writing Stories](./writing-stories.md)
- [CLI & Capture](./cli-and-capture.md)
- [Annotations & AI / VRT Integration](./annotations-and-ai.md)
