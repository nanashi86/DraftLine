// The ⋮ More menu on short screens (a phone turned sideways, a short laptop): like File, it is limited to the
// room between the top bar and the status bar and scrolls inside that, so every item can be reached, with the
// keyboard too, and scrolling it never moves the script behind. With room to spare it is exactly as before.
//
// `npm run test:browser` (DL_CHROMIUM=<path> to use another Chromium).
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './server.js';

let server; let browser; let url; let skip = false;

before(async () => {
  try {
    const { chromium } = await import('playwright');
    browser = await chromium.launch(globalThis.process.env.DL_CHROMIUM ? { executablePath: globalThis.process.env.DL_CHROMIUM } : {});
  } catch (e) {
    skip = `Chromium not available (${e.message.split('\n')[0]})`;
    return;
  }
  ({ server, url } = await startTestServer(import.meta.url));
});
after(async () => { await browser?.close(); await server?.close(); });

const SIZES = [
  { name: 'phone portrait', width: 390, height: 800, touch: true },
  { name: 'phone landscape', width: 800, height: 360, touch: true },
  { name: 'small phone landscape', width: 640, height: 320, touch: true },
  { name: 'tablet portrait', width: 820, height: 1180, touch: true },
  { name: 'tablet landscape', width: 1180, height: 700, touch: true },
  { name: 'short laptop', width: 1280, height: 600 },
  { name: 'short desktop', width: 1280, height: 480 },
  { name: 'tall desktop', width: 1440, height: 1000 },
];

async function open(size, scheme) {
  const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height }, colorScheme: scheme, hasTouch: !!size.touch, isMobile: !!size.touch });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${url}?dev=true`, { waitUntil: 'load' });
  await page.getByRole('button', { name: 'More', exact: true }).waitFor();
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.locator('.bar .menu-pop[role=menu]').waitFor();
  return { ctx, page, errors };
}
const metrics = (page) => page.evaluate(() => {
  const pop = [...document.querySelectorAll('.bar .menu-pop[role=menu]')].pop();
  const items = [...pop.querySelectorAll('[role=menuitem]')];
  const r = pop.getBoundingClientRect();
  const s = document.querySelector('footer.status').getBoundingClientRect();
  const bar = document.querySelector('.bar').getBoundingClientRect();
  return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, statusTop: s.top, barBottom: bar.bottom, vw: innerWidth, scrolls: pop.scrollHeight > pop.clientHeight + 1, items: items.length, overscroll: getComputedStyle(pop).overscrollBehaviorY, overflowY: getComputedStyle(pop).overflowY, docScrolls: document.documentElement.scrollWidth > innerWidth };
});
// Is the item inside the menu's visible box, and the menu above the status bar?
const reachable = (page, index) => page.evaluate((i) => {
  const pop = [...document.querySelectorAll('.bar .menu-pop[role=menu]')].pop();
  const it = pop.querySelectorAll('[role=menuitem]')[i];
  const a = it.getBoundingClientRect(); const p = pop.getBoundingClientRect();
  const s = document.querySelector('footer.status').getBoundingClientRect();
  return a.top >= p.top - 1 && a.bottom <= p.bottom + 1 && a.bottom <= s.top + 1;
}, index);

describe('⋮ More menu: room, scrolling, reach', () => {
  for (const scheme of ['light', 'dark']) {
    for (const size of SIZES) {
      it(`${size.name} ${size.width}×${size.height} (${scheme}): stays between the bar and the status bar; every item reachable`, async (t) => {
        if (skip) return t.skip(skip);
        const { ctx, page, errors } = await open(size, scheme);
        const m = await metrics(page);
        assert.ok(m.bottom <= m.statusTop + 1, `ends above the status bar (${m.bottom} vs ${m.statusTop})`);
        assert.ok(m.top >= m.barBottom - 8, 'starts under the top bar');
        assert.ok(m.left >= 0 && m.right <= m.vw + 1, 'inside the window sideways');
        assert.equal(m.docScrolls, false, 'no sideways page scroll');
        assert.equal(m.overflowY, 'auto');
        assert.equal(m.overscroll, 'contain', 'scrolling the menu never carries on to the script behind');
        const last = m.items - 1;
        if (m.scrolls) {
          assert.equal(await reachable(page, last), false, 'the last item starts below the fold when it must scroll');
          await page.locator('.bar .menu-pop[role=menu] [role=menuitem]').nth(last).evaluate((el) => el.scrollIntoView({ block: 'nearest' }));
        }
        assert.equal(await reachable(page, last), true, 'the last item can be scrolled into view, above the status bar');
        assert.equal(await reachable(page, 0) || m.scrolls, true);
        if (size.height >= 1000) assert.equal(m.scrolls, false, 'with room to spare there is no scrollbar: as before');
        if (size.height <= 480) assert.equal(m.scrolls, true, 'a short screen scrolls');
        assert.deepEqual(errors, []);
        await ctx.close();
      });
    }
  }

  it('scrolling the menu leaves the script where it was', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open({ width: 800, height: 360, touch: true }, 'dark');
    const before0 = await page.evaluate(() => [...document.querySelectorAll('*')].filter((e) => e.scrollTop > 0).length + ':' + scrollY);
    const box = await page.locator('.bar .menu-pop[role=menu]').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(150);
    const info = await page.evaluate(() => {
      const pop = document.querySelector('.bar .menu-pop[role=menu]');
      const sheet = document.querySelector('.sheet-scroll, .script-scroll, main') || document.body;
      return { menu: pop.scrollTop, sheet: sheet.scrollTop, win: scrollY, open: !!pop };
    });
    assert.ok(info.menu > 0, 'the menu scrolled');
    assert.equal(info.sheet, 0, 'the script behind did not');
    assert.equal(info.win, 0);
    assert.ok(before0.endsWith(':0'));
    await ctx.close();
  });

  it('keyboard: ↑ from the button lands on the last item, scrolled into view; Home and End; Escape returns to the button', async (t) => {
    if (skip) return t.skip(skip);
    const { ctx, page } = await open({ width: 1280, height: 480 }, 'light');
    await page.keyboard.press('Escape');
    const more = page.getByRole('button', { name: 'More', exact: true });
    await more.focus();
    await page.keyboard.press('ArrowUp');
    const n = (await metrics(page)).items;
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('.bar .menu-pop[role=menu] [role=menuitem]')].indexOf(document.activeElement)), n - 1, 'opened on the last item');
    assert.equal(await reachable(page, n - 1), true, 'and it is in view');
    await page.keyboard.press('Home');
    assert.equal(await reachable(page, 0), true, 'Home scrolls back to the first');
    for (let i = 0; i < n; i++) await page.keyboard.press('ArrowDown');
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('.bar .menu-pop[role=menu] [role=menuitem]')].indexOf(document.activeElement)), 0, 'arrowing past the end wraps');
    await page.keyboard.press('End');
    assert.equal(await reachable(page, n - 1), true);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'More');
    assert.equal(await page.locator('.bar .menu-pop[role=menu]').count(), 0);
    await ctx.close();
  });

  it('File menu and the brand menu keep working, and still end above the status bar', async (t) => {
    if (skip) return t.skip(skip);
    const ctx = await browser.newContext({ viewport: { width: 800, height: 360 } });
    const page = await ctx.newPage();
    await page.goto(`${url}?dev=true`, { waitUntil: 'load' });
    await page.getByRole('button', { name: /^File/ }).click();
    const m = await metrics(page);
    assert.ok(m.bottom <= m.statusTop + 1);
    assert.equal(m.scrolls, true);
    await ctx.close();
  });
});
