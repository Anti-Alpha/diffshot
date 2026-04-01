/**
 * capture.js — Screenshot capture using Playwright headless Chromium
 */

import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';

/**
 * Capture a full-page screenshot and save as PNG.
 *
 * @param {object} opts
 * @param {string} opts.url        - URL to capture
 * @param {number} opts.width      - Viewport width in px
 * @param {number} opts.height     - Viewport height in px
 * @param {string} opts.outPath    - Absolute or relative path to save the PNG
 * @param {boolean} [opts.fullPage=true] - Capture full scrollable page
 * @returns {Promise<{outPath: string, width: number, height: number}>}
 */
export async function capture({ url, width = 1280, height = 800, outPath, fullPage = true }) {
  // Ensure parent directory exists
  const dir = path.dirname(outPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 1,
    });

    const page = await context.newPage();

    // Navigate and wait for network idle
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30_000 });

    // Give any animations a moment to settle
    await page.waitForTimeout(300);

    await page.screenshot({
      path: outPath,
      fullPage,
      type: 'png',
    });

    await context.close();
    return { outPath, width, height };
  } finally {
    await browser.close();
  }
}
