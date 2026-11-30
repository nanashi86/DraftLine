// Typing-latency benchmark: how long a keystroke takes to reach the screen at 1, ~50 and ~106 pages.
//
//   npm run build && npx vite preview --port 4173 &
//   DL_CHROMIUM=<path> node scripts/typing-bench.mjs <feature-length.fountain> [url] [label]
//
// The fixture is cut at scene boundaries to three lengths. For each length it types 40 characters into an Action
// line at the start, middle and end of the script (120 ms apart, like a writer, not a stress test) and reports
// the keydown → next frame latency (median, p95) and the browser's own per-key script / layout / style / task time.
// Production build, 1400×900, a fresh profile, no extensions: numbers compare between runs on the same machine.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [, , file, url = 'http://localhost:4173/?dev=true', label = ''] = process.argv;
if (!file) { console.error('usage: node scripts/typing-bench.mjs <fixture.fountain> [url] [label]'); process.exit(1); }
const full = readFileSync(file, 'utf8');
const cut = (frac) => {
  const parts = full.split(/\n(?=(?:INT|EXT)\.)/);
  return parts.slice(0, Math.max(2, Math.round(parts.length * frac))).join('\n') + '\n';
};
const dir = mkdtempSync(join(tmpdir(), 'dl-bench-'));
const only = globalThis.process.env.DL_ONLY;
const fixtures = [['short', 0.02], ['half', 0.47], ['full', 1]].filter(([n]) => !only || only.split(',').includes(n)).map(([n, f]) => { const p = join(dir, `${n}.fountain`); writeFileSync(p, cut(f)); return [n, p]; });

const b = await chromium.launch(process.env.DL_CHROMIUM ? { executablePath: process.env.DL_CHROMIUM } : {});
const results = [];
for (const [name, path] of fixtures) {
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } });
  await ctx.route(/cloudflareinsights|googletagmanager/, (r) => r.abort());
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'load' });
  await page.locator('input[type=file]').first().setInputFiles(path);
  await page.waitForTimeout(4000);
  const pages = await page.locator('.page-card').count();
  const elements = await page.locator('.sheet textarea.el-input').count();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  const out = { script: name, pages, elements };
  for (const where of ['start', 'middle', 'end']) {
    await page.evaluate((w) => {
      const els = [...document.querySelectorAll('.sheet .el-action textarea.el-input')];
      const i = w === 'start' ? 0 : w === 'middle' ? Math.floor(els.length / 2) : els.length - 1;
      els[i].scrollIntoView({ block: 'center' }); els[i].focus(); els[i].setSelectionRange(5, 5);
      window.__lat = [];
      if (!window.__hooked) {
        window.__hooked = true;
        document.addEventListener('keydown', (e) => { const t0 = e.timeStamp; requestAnimationFrame(() => setTimeout(() => window.__lat.push(performance.now() - t0), 0)); }, true);
      }
    }, where);
    await page.waitForTimeout(500);
    const m0 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
    for (let k = 0; k < 40; k++) { await page.keyboard.type('x'); await page.waitForTimeout(120); }
    const m1 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
    const lat = (await page.evaluate(() => window.__lat)).sort((a, c) => a - c);
    const per = (k) => Math.round(((m1[k] - m0[k]) * 1000) / 40 * 10) / 10;
    out[where] = { median: +lat[lat.length >> 1].toFixed(1), p95: +lat[Math.floor(lat.length * 0.95)].toFixed(1), script: per('ScriptDuration'), layout: per('LayoutDuration'), style: per('RecalcStyleDuration'), task: per('TaskDuration') };
  }
  results.push(out);
  await ctx.close();
}
await b.close();
console.log(JSON.stringify({ label, results }, null, 1));
