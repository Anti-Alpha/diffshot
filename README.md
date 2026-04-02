# 📸 diffshot

> **git diff, but for screenshots**

[![npm version](https://img.shields.io/npm/v/diffshot)](https://www.npmjs.com/package/diffshot)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node >= 18](https://img.shields.io/badge/node-%3E%3D18-brightgreen)](https://nodejs.org)

Diffshot is a zero-config CLI that captures screenshots of your web app before and after code changes, then diffs them visually to show you **exactly which pixels changed**.

Stop playing "spot the difference" manually. Let diffshot do it.

---

## Quick start

```bash
npx diffshot capture before
# make your changes
npx diffshot capture after
npx diffshot diff before after
# → opens an HTML report: before / highlighted diff / after
```

---

## Install

```bash
# Global install (recommended)
npm install -g diffshot
npx playwright install chromium

# Or run without installing
npx diffshot --help
```

---

## Usage

### Capture a snapshot

```bash
# Capture with defaults (http://localhost:3000, 1280×800)
diffshot capture before

# Specific URL + viewport
diffshot capture before --url http://localhost:3000/dashboard --width 1440 --height 900
```

Snapshots are saved to `.diffshot/snapshots/<name>.png`.

### Make changes, capture again

```bash
diffshot capture after --url http://localhost:3000/dashboard
```

### Diff two snapshots

```bash
diffshot diff before after
```

Output:

```
✔ Diff complete — 3.42% pixels changed (35,124 / 1,024,000)
  Diff image  → .diffshot/diffs/before-vs-after.diff.png
  HTML report → .diffshot/diffs/before-vs-after.html
```

Open the HTML report for a side-by-side view: before → diff overlay → after.

### Watch mode

```bash
# Auto-diff on every file change in ./src
diffshot watch http://localhost:3000 --dir ./src
```

---

## Options

| Option | Default | Description |
|--------|---------|-------------|
| `--url <url>` | `http://localhost:3000` | URL to screenshot |
| `--width <px>` | `1280` | Viewport width |
| `--height <px>` | `800` | Viewport height |
| `--threshold <0-1>` | `0.1` | Pixel match sensitivity (diff only) |
| `--dir <path>` | `.` | Directory to watch (watch mode) |

---

## Output structure

```
your-project/
└── .diffshot/
    ├── snapshots/
    │   ├── before.png
    │   └── after.png
    └── diffs/
        ├── before-vs-after.diff.png    ← colored diff overlay
        └── before-vs-after.html        ← self-contained HTML report
```

Add `.diffshot/` to your `.gitignore` or commit specific snapshots as golden baselines.

---

## How it works

1. **Capture** — Playwright (headless Chromium) loads your URL and takes a PNG screenshot
2. **Diff** — `pixelmatch` compares pixels. Changed pixels → red. Anti-aliased changes → green. Unchanged → dimmed.
3. **Report** — Self-contained HTML file with all three images embedded as base64. Share it with anyone, no server required.

---

## Recipes

```bash
# Before a big refactor — save a named snapshot
diffshot capture pre-refactor --url http://localhost:3000

# ... make changes ...

diffshot diff pre-refactor post-refactor

# More sensitive diff (catches subtle color changes)
diffshot diff before after --threshold 0.02

# Less sensitive (ignores minor font rendering differences)
diffshot diff before after --threshold 0.25

# Capture multiple breakpoints
diffshot capture mobile-before --url http://localhost:3000 --width 375 --height 812
diffshot capture desktop-before --url http://localhost:3000 --width 1440 --height 900
```

---

## CI / GitHub Actions

```yaml
# .github/workflows/visual-diff.yml
name: Visual Diff

on: [pull_request]

jobs:
  diff:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npm ci
      - run: npx playwright install chromium --with-deps
      - run: npm start &  # start your dev server
      - run: sleep 5      # wait for it to boot
      - run: npx diffshot capture pr-build
      # Optionally compare against a baseline committed to the repo
      # - run: npx diffshot diff baseline pr-build
      - uses: actions/upload-artifact@v4
        with:
          name: diffshot-report
          path: .diffshot/
```

---

## Roadmap

- [ ] `diffshot open` — open the latest report in the browser
- [ ] `diffshot list` — list all snapshots with timestamps
- [ ] Config file (`.diffshot.config.js`) for multi-URL batches
- [ ] GitHub Actions action wrapper
- [ ] Slack/Discord webhook when diff exceeds threshold

---

## Requirements

- Node.js ≥ 18
- Chromium (installed via `npx playwright install chromium`)
- A running web server to screenshot

---

## License

MIT © 2026
