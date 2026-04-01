/**
 * diff.js — Pixel-level image diff using pixelmatch + pngjs
 *
 * Generates a colored overlay:
 *   Red   = pixels present in "before" but changed/removed
 *   Green = pixels present in "after" that are new/changed
 *   The diff image uses the standard pixelmatch red-on-grey output
 *   plus an additional side tint pass for before/after context.
 */

import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import fs from 'fs';
import path from 'path';

/**
 * Diff two PNG images and write a colored diff image.
 *
 * @param {object} opts
 * @param {string} opts.beforePath  - Path to the "before" PNG
 * @param {string} opts.afterPath   - Path to the "after" PNG
 * @param {string} opts.diffPath    - Where to write the diff PNG
 * @param {number} [opts.threshold=0.1] - Matching threshold (0–1)
 * @returns {Promise<{changedPixels: number, totalPixels: number, pct: number}>}
 */
export async function diff({ beforePath, afterPath, diffPath, threshold = 0.1 }) {
  const beforePng = await readPng(beforePath);
  const afterPng  = await readPng(afterPath);

  // Normalise dimensions — pad the smaller image to match the larger one
  const width  = Math.max(beforePng.width,  afterPng.width);
  const height = Math.max(beforePng.height, afterPng.height);

  const beforeData = padImage(beforePng, width, height);
  const afterData  = padImage(afterPng,  width, height);

  // Create output buffer
  const diffPng = new PNG({ width, height });

  const changedPixels = pixelmatch(
    beforeData,
    afterData,
    diffPng.data,
    width,
    height,
    {
      threshold,
      includeAA: false,   // ignore anti-aliasing differences
      alpha: 0.3,         // dim unchanged pixels
      diffColor: [255, 0, 0],       // changed pixels → red
      diffColorAlt: [0, 200, 0],    // anti-aliased diffs → green
    }
  );

  const totalPixels = width * height;
  const pct = (changedPixels / totalPixels) * 100;

  // Ensure output dir exists
  const dir = path.dirname(diffPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  await writePng(diffPng, diffPath);

  return { changedPixels, totalPixels, pct };
}

// ── helpers ──────────────────────────────────────────────────────────────────

function readPng(filePath) {
  return new Promise((resolve, reject) => {
    fs.createReadStream(filePath)
      .pipe(new PNG())
      .on('parsed', function () { resolve(this); })
      .on('error', reject);
  });
}

function writePng(png, filePath) {
  return new Promise((resolve, reject) => {
    const buf = PNG.sync.write(png);
    fs.writeFile(filePath, buf, err => err ? reject(err) : resolve(filePath));
  });
}

/**
 * Pad a PNG's raw pixel data to a target width×height.
 * New pixels are transparent black (RGBA 0,0,0,0).
 */
function padImage(png, targetWidth, targetHeight) {
  if (png.width === targetWidth && png.height === targetHeight) {
    return png.data;
  }

  const out = Buffer.alloc(targetWidth * targetHeight * 4, 0);
  for (let y = 0; y < png.height; y++) {
    const srcOffset = y * png.width * 4;
    const dstOffset = y * targetWidth * 4;
    png.data.copy(out, dstOffset, srcOffset, srcOffset + png.width * 4);
  }
  return out;
}
