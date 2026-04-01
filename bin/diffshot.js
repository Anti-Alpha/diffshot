#!/usr/bin/env node

import { program } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { capture } from '../src/capture.js';
import { diff } from '../src/diff.js';
import { generateReport } from '../src/report.js';
import { watch } from 'fs';
import { createRequire } from 'module';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '../package.json'), 'utf8'));

const DIFFSHOT_DIR = '.diffshot';
const SNAPSHOTS_DIR = path.join(DIFFSHOT_DIR, 'snapshots');
const DIFFS_DIR = path.join(DIFFSHOT_DIR, 'diffs');

function ensureDirs() {
  [DIFFSHOT_DIR, SNAPSHOTS_DIR, DIFFS_DIR].forEach(dir => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  });
}

program
  .name('diffshot')
  .description(chalk.bold('📸 Visual screenshot diff for web apps') + '\n   Think "git diff but for screenshots"')
  .version(pkg.version);

// ── capture ──────────────────────────────────────────────────────────────────
program
  .command('capture <name>')
  .description('Capture a screenshot and save as a named snapshot')
  .option('-u, --url <url>', 'URL to screenshot', 'http://localhost:3000')
  .option('-w, --width <px>', 'Viewport width', '1280')
  .option('-H, --height <px>', 'Viewport height', '800')
  .action(async (name, opts) => {
    ensureDirs();
    const spinner = ora(`Capturing ${chalk.cyan(name)} from ${chalk.underline(opts.url)}`).start();
    const outPath = path.join(SNAPSHOTS_DIR, `${name}.png`);
    try {
      await capture({
        url: opts.url,
        width: parseInt(opts.width),
        height: parseInt(opts.height),
        outPath,
      });
      spinner.succeed(chalk.green(`Snapshot saved → ${chalk.bold(outPath)}`));
    } catch (err) {
      spinner.fail(chalk.red(`Capture failed: ${err.message}`));
      process.exit(1);
    }
  });

// ── diff ─────────────────────────────────────────────────────────────────────
program
  .command('diff <before> <after>')
  .description('Diff two named snapshots and output a visual diff image + HTML report')
  .option('-t, --threshold <0-1>', 'Pixel match threshold (0 = exact, 1 = all match)', '0.1')
  .action(async (before, after, opts) => {
    ensureDirs();
    const beforePath = path.join(SNAPSHOTS_DIR, `${before}.png`);
    const afterPath  = path.join(SNAPSHOTS_DIR, `${after}.png`);

    if (!fs.existsSync(beforePath)) {
      console.error(chalk.red(`✖ Snapshot not found: ${beforePath}`));
      process.exit(1);
    }
    if (!fs.existsSync(afterPath)) {
      console.error(chalk.red(`✖ Snapshot not found: ${afterPath}`));
      process.exit(1);
    }

    const spinner = ora(`Diffing ${chalk.cyan(before)} → ${chalk.cyan(after)}`).start();
    const diffName = `${before}-vs-${after}`;
    const diffPath   = path.join(DIFFS_DIR, `${diffName}.diff.png`);
    const reportPath = path.join(DIFFS_DIR, `${diffName}.html`);

    try {
      const { changedPixels, totalPixels, pct } = await diff({
        beforePath,
        afterPath,
        diffPath,
        threshold: parseFloat(opts.threshold),
      });

      const color = pct > 5 ? chalk.red : pct > 0 ? chalk.yellow : chalk.green;
      spinner.succeed(
        `Diff complete — ${color(`${pct.toFixed(2)}% pixels changed`)} (${changedPixels.toLocaleString()} / ${totalPixels.toLocaleString()})`
      );
      console.log(`  Diff image → ${chalk.bold(diffPath)}`);

      await generateReport({ beforePath, afterPath, diffPath, reportPath, before, after, pct, changedPixels, totalPixels });
      console.log(`  HTML report → ${chalk.bold(reportPath)}`);
    } catch (err) {
      spinner.fail(chalk.red(`Diff failed: ${err.message}`));
      process.exit(1);
    }
  });

// ── watch ─────────────────────────────────────────────────────────────────────
program
  .command('watch <url>')
  .description('Watch for file changes and auto-capture screenshots')
  .option('-w, --width <px>', 'Viewport width', '1280')
  .option('-H, --height <px>', 'Viewport height', '800')
  .option('-d, --dir <path>', 'Directory to watch', '.')
  .action(async (url, opts) => {
    ensureDirs();
    console.log(chalk.bold(`👁  Watching ${chalk.underline(opts.dir)} for changes…`));
    console.log(chalk.dim(`   Screenshotting ${chalk.underline(url)} on each change\n`));

    let counter = 0;
    let debounce = null;

    const doCapture = async () => {
      counter++;
      const name = `watch-${String(counter).padStart(4, '0')}`;
      const outPath = path.join(SNAPSHOTS_DIR, `${name}.png`);
      const spinner = ora(`Change detected — capturing ${chalk.cyan(name)}`).start();
      try {
        await capture({ url, width: parseInt(opts.width), height: parseInt(opts.height), outPath });
        spinner.succeed(`Snapshot saved → ${chalk.bold(outPath)}`);

        // Auto-diff against previous if we have one
        if (counter > 1) {
          const prevName = `watch-${String(counter - 1).padStart(4, '0')}`;
          const prevPath = path.join(SNAPSHOTS_DIR, `${prevName}.png`);
          const diffOutPath = path.join(DIFFS_DIR, `${prevName}-vs-${name}.diff.png`);
          const { pct } = await diff({
            beforePath: prevPath,
            afterPath: outPath,
            diffPath: diffOutPath,
            threshold: 0.1,
          });
          const color = pct > 5 ? chalk.red : pct > 0 ? chalk.yellow : chalk.green;
          console.log(`  Auto-diff: ${color(`${pct.toFixed(2)}% changed`)} → ${chalk.dim(diffOutPath)}`);
        }
      } catch (err) {
        spinner.fail(chalk.red(`Error: ${err.message}`));
      }
    };

    // Capture initial baseline
    await doCapture();

    watch(opts.dir, { recursive: true }, (event, filename) => {
      if (!filename) return;
      // Ignore .diffshot dir
      if (filename.startsWith('.diffshot')) return;
      clearTimeout(debounce);
      debounce = setTimeout(doCapture, 500);
    });

    console.log(chalk.dim('\nPress Ctrl+C to stop.\n'));
  });

program.parse();
