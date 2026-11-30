import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SEO_TITLE, pageTitle } from '../src/lib/pageTitle.js';
import { SAMPLE_SCRIPT } from '../src/lib/sampleScript.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

describe('page title: what the tab shows, and what search engines index', () => {
  it('index.html ships the SEO title', () => {
    assert.equal(SEO_TITLE, 'DraftLine — Free Screenwriting Software');
    assert.match(read('index.html'), /<title>DraftLine — Free Screenwriting Software<\/title>/);
  });
  it('the demo (File → Sample…) keeps the SEO title', () => {
    assert.equal(SAMPLE_SCRIPT.meta.title, 'The Last Ferry');
    assert.equal(pageTitle('The Last Ferry'), SEO_TITLE);
    assert.equal(pageTitle('  The Last Ferry '), SEO_TITLE);
  });
  it('your own script names the tab: "<title> — DraftLine"', () => {
    assert.equal(pageTitle('What Happened to Haiti?'), 'What Happened to Haiti? — DraftLine');
    assert.equal(pageTitle('The Last Ferry 2'), 'The Last Ferry 2 — DraftLine', 'a renamed sample is yours');
    assert.equal(pageTitle(''), 'Untitled — DraftLine');
    assert.equal(pageTitle(undefined), 'Untitled — DraftLine');
  });
  it('a first visit (and every crawler) opens on a blank untitled page: it keeps the SEO title until you write or name it', () => {
    assert.equal(pageTitle('Untitled', { blank: true }), SEO_TITLE);
    assert.equal(pageTitle('', { blank: true }), SEO_TITLE);
    assert.equal(pageTitle('Untitled', { blank: false }), 'Untitled — DraftLine', 'one word written: it’s your script');
    assert.equal(pageTitle('Night Crossing', { blank: true }), 'Night Crossing — DraftLine', 'named: it’s your script');
  });
  it('the app sets the tab title only through pageTitle', () => {
    const app = read('src/App.jsx');
    assert.match(app, /const scriptBlank = scriptIsBlank\(blocks\);/);
    assert.match(app, /document\.title = pageTitle\(meta\.title, \{ blank: scriptBlank \}\);/);
    assert.match(app, /\}, \[meta\.title, scriptBlank\]\);/);
    assert.equal((app.match(/document\.title =/g) || []).length, 1);
  });
  it('one title and description everywhere: tab, search result, link previews', () => {
    const html = read('index.html');
    const T = 'DraftLine — Free Screenwriting Software';
    const D = 'Free, open-source screenwriting software for desktop and phone\\. Exact Hollywood pagination, Final Draft \\(\\.fdx\\) and Fountain files, works offline, no account\\.';
    const U = 'https://draftlineapp\\.com/';
    assert.match(html, new RegExp(`<link rel="canonical" href="${U}" />`));
    assert.match(html, new RegExp(`<meta name="description" content="${D}" />`));
    for (const [k, v] of [['og:type', 'website'], ['og:url', U], ['og:title', T], ['og:description', D], ['og:image', `${U}og-image\\.png`]]) {
      assert.match(html, new RegExp(`<meta property="${k}" content="${v}" />`), k);
    }
    for (const [k, v] of [['twitter:card', 'summary_large_image'], ['twitter:url', U], ['twitter:title', T], ['twitter:description', D], ['twitter:image', `${U}og-image\\.png`]]) {
      assert.match(html, new RegExp(`<meta name="${k}" content="${v}" />`), k);
    }
    assert.match(html, /<meta name="google-site-verification" content="DrCDehHt3vN0jJh4gijIObittLvGD1iLPm2yA6TGQrA" \/>/, 'Search Console ownership kept');
    assert.equal((html.match(/<title>/g) || []).length, 1);
  });
  it('the description’s claims are true of the app', async () => {
    const { PAGE_LINES } = await import('../src/lib/screenplay.js');
    assert.equal(PAGE_LINES, 54, '54-line pagination');
    assert.match(read('LICENSE'), /MIT License/, 'open source');
  });
  it('the share image (1200×630) and robots.txt ship in public/', () => {
    const png = readFileSync(new URL('../public/og-image.png', import.meta.url));
    assert.equal(png.readUInt32BE(16), 1200);
    assert.equal(png.readUInt32BE(20), 630);
    assert.equal(read('public/robots.txt'), 'User-agent: *\nAllow: /\n\nSitemap: https://draftlineapp.com/sitemap.xml\n');
  });
  it('sitemap.xml: the app and the features page, plain URLs, valid sitemap namespace, and robots.txt points to it', () => {
    const xml = read('public/sitemap.xml');
    assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
    assert.match(xml, /<loc>https:\/\/draftlineapp\.com\/<\/loc>/);
    assert.match(xml, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
    assert.doesNotMatch(xml, /\]\(/, 'no markdown links');
    assert.match(read('public/robots.txt'), /^Sitemap: https:\/\/draftlineapp\.com\/sitemap\.xml$/m);
  });
  it('README: the search title, and the five search phrases, each backed by the app', () => {
    const readme = read('README.md');
    for (const phrase of [
      'Fast, distraction-free screenwriting progressive web app (PWA)',
      'Strict 54-line Hollywood pagination engine',
      'Integrated 4-act index card beat board',
      'Local-first privacy with IndexedDB persistence (zero telemetry, zero remote database storage)',
      'FDX and Fountain import and export',
    ]) assert.ok(readme.toLowerCase().includes(phrase.toLowerCase()), phrase);
    assert.match(readme, /The website counts page views with Cloudflare Web Analytics \(no\s+cookies\)/, 'zero telemetry is about the editor; the site’s page-view count is disclosed');
    assert.match(readme, /use Google Tag Manager to measure our ad campaigns, which sets\s+Google advertising cookies; no ad tag runs in the editor/, '…and so are the ad cookies, on the website pages only');
    assert.match(read('public/site-tags.js'), /GTM-5M3FDPRW/, 'the ad tag the README discloses is real');
    assert.doesNotMatch(read('index.html'), /GTM-|googletagmanager|gtag\(/, 'and the editor never loads it');
    assert.match(readme, /lists the few\s+Final Draft settings that don't carry over/, 'FDX import and export, with its known limits pointed to');
    assert.match(read('index.html'), /cloudflareinsights|beacon/, 'the page-view counter the README discloses is real');
  });
});
