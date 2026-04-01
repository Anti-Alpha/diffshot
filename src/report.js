/**
 * report.js — Generate a self-contained HTML visual diff report
 */

import fs from 'fs';
import path from 'path';

/**
 * Generate an HTML report showing before / diff / after side by side.
 *
 * @param {object} opts
 * @param {string} opts.beforePath   - Path to the before PNG
 * @param {string} opts.afterPath    - Path to the after PNG
 * @param {string} opts.diffPath     - Path to the diff PNG
 * @param {string} opts.reportPath   - Where to write the HTML file
 * @param {string} opts.before       - Name of the before snapshot
 * @param {string} opts.after        - Name of the after snapshot
 * @param {number} opts.pct          - % pixels changed
 * @param {number} opts.changedPixels
 * @param {number} opts.totalPixels
 */
export async function generateReport({
  beforePath, afterPath, diffPath, reportPath,
  before, after, pct, changedPixels, totalPixels,
}) {
  // Embed images as base64 so the report is fully self-contained
  const beforeB64 = toBase64(beforePath);
  const afterB64  = toBase64(afterPath);
  const diffB64   = toBase64(diffPath);

  const statusColor = pct > 5 ? '#e74c3c' : pct > 0 ? '#f39c12' : '#27ae60';
  const statusLabel = pct > 5 ? '⚠ Significant changes' : pct > 0 ? '~ Minor changes' : '✓ No visible changes';
  const timestamp   = new Date().toLocaleString();

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Diffshot: ${before} vs ${after}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: #0d1117;
      color: #e6edf3;
      min-height: 100vh;
    }
    header {
      background: #161b22;
      border-bottom: 1px solid #30363d;
      padding: 20px 32px;
      display: flex;
      align-items: center;
      gap: 16px;
    }
    header h1 { font-size: 1.4rem; font-weight: 700; }
    header .logo { font-size: 2rem; }
    .meta { margin-left: auto; text-align: right; font-size: 0.85rem; color: #8b949e; }
    .status-badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 20px;
      font-weight: 600;
      font-size: 0.9rem;
      background: ${statusColor}22;
      color: ${statusColor};
      border: 1px solid ${statusColor}44;
    }
    .stats {
      background: #161b22;
      border-bottom: 1px solid #30363d;
      padding: 16px 32px;
      display: flex;
      gap: 32px;
      font-size: 0.9rem;
      color: #8b949e;
    }
    .stats strong { color: #e6edf3; }
    .stat-pct { font-size: 2rem; font-weight: 800; color: ${statusColor}; }
    main { padding: 32px; }
    .panel-grid {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 20px;
    }
    .panel {
      background: #161b22;
      border: 1px solid #30363d;
      border-radius: 8px;
      overflow: hidden;
    }
    .panel-header {
      padding: 12px 16px;
      border-bottom: 1px solid #30363d;
      font-size: 0.85rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #8b949e;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .panel-header .dot {
      width: 10px; height: 10px; border-radius: 50%;
    }
    .dot-before { background: #58a6ff; }
    .dot-diff   { background: ${statusColor}; }
    .dot-after  { background: #3fb950; }
    .panel img {
      width: 100%;
      display: block;
      image-rendering: pixelated;
    }
    .diff-legend {
      padding: 12px 16px;
      font-size: 0.8rem;
      color: #8b949e;
      border-top: 1px solid #30363d;
      display: flex;
      gap: 16px;
    }
    .legend-item { display: flex; align-items: center; gap: 6px; }
    .legend-swatch {
      width: 12px; height: 12px; border-radius: 2px;
    }
    footer {
      text-align: center;
      padding: 24px;
      font-size: 0.8rem;
      color: #484f58;
      border-top: 1px solid #30363d;
      margin-top: 32px;
    }
  </style>
</head>
<body>
  <header>
    <span class="logo">📸</span>
    <div>
      <h1>Diffshot Visual Report</h1>
      <div style="margin-top:4px">
        <span style="color:#8b949e">${before}</span>
        <span style="color:#484f58; margin: 0 8px">→</span>
        <span style="color:#8b949e">${after}</span>
      </div>
    </div>
    <div class="meta">
      <div class="status-badge">${statusLabel}</div>
      <div style="margin-top:6px">${timestamp}</div>
    </div>
  </header>

  <div class="stats">
    <div>
      <div class="stat-pct">${pct.toFixed(2)}%</div>
      <div>pixels changed</div>
    </div>
    <div>
      <div><strong>${changedPixels.toLocaleString()}</strong></div>
      <div>changed pixels</div>
    </div>
    <div>
      <div><strong>${totalPixels.toLocaleString()}</strong></div>
      <div>total pixels</div>
    </div>
    <div>
      <div><strong>${(totalPixels - changedPixels).toLocaleString()}</strong></div>
      <div>unchanged pixels</div>
    </div>
  </div>

  <main>
    <div class="panel-grid">
      <div class="panel">
        <div class="panel-header">
          <span class="dot dot-before"></span>
          Before — ${before}
        </div>
        <img src="${beforeB64}" alt="Before screenshot" />
      </div>

      <div class="panel">
        <div class="panel-header">
          <span class="dot dot-diff"></span>
          Diff
        </div>
        <img src="${diffB64}" alt="Diff overlay" />
        <div class="diff-legend">
          <div class="legend-item">
            <div class="legend-swatch" style="background:#ff0000"></div>
            Changed / removed
          </div>
          <div class="legend-item">
            <div class="legend-swatch" style="background:#00c800"></div>
            Anti-aliased diffs
          </div>
          <div class="legend-item">
            <div class="legend-swatch" style="background:#888; opacity:0.5"></div>
            Unchanged (dimmed)
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <span class="dot dot-after"></span>
          After — ${after}
        </div>
        <img src="${afterB64}" alt="After screenshot" />
      </div>
    </div>
  </main>

  <footer>
    Generated by <strong>diffshot</strong> v0.1.0 — "git diff but for screenshots"
  </footer>
</body>
</html>`;

  fs.writeFileSync(reportPath, html, 'utf8');
  return reportPath;
}

function toBase64(filePath) {
  const buf = fs.readFileSync(filePath);
  return `data:image/png;base64,${buf.toString('base64')}`;
}
