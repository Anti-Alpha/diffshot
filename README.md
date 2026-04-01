# 📸 Diffshot

> **"git diff but for screenshots"**

Diffshot is a developer CLI tool that captures screenshots of your web app before and after code changes, then diffs them visually to show exactly what changed in the UI.

Stop playing "spot the difference" by eye. Let Diffshot show you the pixels that changed.

---

## Why Diffshot?

- You change a CSS variable and wonder if it affected something unexpected
- You're reviewing a PR and want to see the visual impact
- You want a snapshot history of your UI over time
- CI/CD visual regression testing without the complexity of a full service

---

## Install

```bash
# Clone or download the repo
git clone https://github.com/you/diffshot.git
cd diffshot
npm install

# Install Playwright's Chromium browser
npx playwright install chromium

# Link globally
npm link

# Now you can run:
diffshot --help
```

---

## Usage

### 1. Capture a snapshot

```bash
# Capture with defaults (http://localhost:3000, 1280×800)
diffshot capture before

# Capture a specific URL at a specific size
diffshot capture before --url http://localhost:3000/dashboard --width 1440 --height 900

# Snapshots are saved to: .diffshot/snapshots/<name>.png
```

### 2. Make your changes, then capture again

```bash
# After your code changes...
diffshot capture after --url http://localhost:3000/dashboard
```

### 3. Diff the snapshots

```bash
diffshot diff before after

# Output:
# ✔ Diff complete — 3.42% pixels changed (35,124 / 1,024,000)
#   Diff image  → .diffshot/diffs/before-vs-after.diff.png
#   HTML report → .diffshot/diffs/before-vs-after.html
```

Open the HTML report for a side-by-side view of before / diff overlay / after.

### 4. Watch mode

```bash
# Auto-captures on file changes and diffs against previous snapshot
diffshot watch http://localhost:3000

# Watch a specific directory
diffshot watch http://localhost:3000 --dir ./src
```

---

## Options

| Option | Description | Default |
|---|---|---|
| `--url <url>` | URL to screenshot | `http://localhost:3000` |
| `--width <px>` | Viewport width | `1280` |
| `--height <px>` | Viewport height | `800` |
| `--threshold <0-1>` | Pixel match sensitivity (diff only) | `0.1` |
| `--dir <path>` | Directory to watch (watch only) | `.` |

---

## File Structure

```
your-project/
└── .diffshot/
    ├── snapshots/
    │   ├── before.png
    │   └── after.png
    └── diffs/
        ├── before-vs-after.diff.png   ← colored diff overlay
        └── before-vs-after.html       ← self-contained HTML report
```

Add `.diffshot/` to your `.gitignore` or commit specific snapshots as your "golden" baseline.

---

## How it works

1. **Capture** — Uses Playwright (headless Chromium) to load your URL and take a full-page PNG screenshot
2. **Diff** — Uses `pixelmatch` to compare pixels. Changed pixels are highlighted in red; anti-aliased differences in green. Unchanged pixels are dimmed.
3. **Report** — Generates a self-contained HTML file with all three images (before/diff/after) embedded as base64, so you can share it without any external dependencies.

---

## Tips

```bash
# Capture before a big refactor
diffshot capture pre-refactor --url http://localhost:3000

# ...make your changes...

# Compare
diffshot diff pre-refactor post-refactor

# Lower threshold = more sensitive (catches subtle color changes)
diffshot diff before after --threshold 0.05

# Higher threshold = less sensitive (ignores minor rendering differences)
diffshot diff before after --threshold 0.2
```

---

## Roadmap

- [ ] `diffshot open` — opens the latest HTML report in browser
- [ ] `diffshot list` — lists all snapshots with timestamps
- [ ] Multi-URL capture (capture a list from a config file)
- [ ] GitHub Actions integration example
- [ ] Slack/Discord webhook notifications when diff exceeds threshold

---

## License

MIT
