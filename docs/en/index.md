# monkey-story Documentation

[Language](../index.md) | [日本語](../ja/index.md)

Documentation for monkey-story, a UI component preview and automated screenshot tool for Garmin Connect IQ (Monkey C).

> **Supported App Types**: `monkey-story` primarily targets **Watch Apps (`watch-app`)**. While UI components in Data Field, Watch Face, or Widget projects can often be previewed using `:render` / `:drawable`, app-type-specific lifecycles and APIs are not fully supported (see [Getting Started — Supported App Types & Limitations](./getting-started.md#supported-app-types--limitations)).

## Contents

1. [Getting Started](./getting-started.md) — Installation, project setup, supported app types, and first run
2. [Writing Stories](./writing-stories.md) — `:render` / `:drawable` / `:view`, `getMeta()`, and override rules
3. [Configuration](./configuration.md) — `monkey-story.config.json` options and resolution priority
4. [CLI & Capture](./cli-and-capture.md) — Commands, simulator controls, capture options, report features, and headless mode
5. [Annotations & AI / VRT Integration](./annotations-and-ai.md) — `annotations.json`, visual diff comparison, region overlays, and `llms-full.md`

## Overview

| Command                   | Description                                                                       |
| ------------------------- | --------------------------------------------------------------------------------- |
| `monkey-story dev`        | Start the simulator, watch files, and rebuild automatically                       |
| `monkey-story capture`    | Capture all stories across devices and generate an interactive HTML visual report |
| `monkey-story build`      | Build a standalone `.prg` file for sideloading onto a watch                       |
| `monkey-story generate`   | Generate files under `.monkey-story/` only                                        |
| `monkey-story ai-context` | Print or export the bundled AI context reference (`llms-full.md`)                 |
| `monkey-story schema`     | Print or export bundled JSON Schemas (`config` / `annotations`)                   |
