# monkey-story Documentation

[Language](../index.md) | [日本語](../ja/index.md)

Documentation for monkey-story, a UI component preview and automated screenshot tool for Garmin Connect IQ (Monkey C).

## Contents

1. [Getting Started](./getting-started.md) — Installation, project setup, and first run
2. [Writing Stories](./writing-stories.md) — `:render` / `:drawable` / `:view`, `getMeta()`, and override rules
3. [Configuration](./configuration.md) — `monkey-story.config.json` options and resolution priority
4. [CLI & Capture](./cli-and-capture.md) — Commands, simulator controls, capture options, and headless mode

## Overview

| Command                 | Description                                                    |
| ----------------------- | -------------------------------------------------------------- |
| `monkey-story dev`      | Start the simulator, watch files, and rebuild automatically    |
| `monkey-story capture`  | Capture all stories across devices and generate an HTML report |
| `monkey-story build`    | Build a standalone `.prg` file for sideloading onto a watch    |
| `monkey-story generate` | Generate files under `.monkey-story/` only                     |
