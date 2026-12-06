// Accessibility checks for the launch site, in a real browser.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const URL = pathToFileURL(path.join(ROOT, 'docs/index.html')).href;
const html = readFileSync(path.join(ROOT, 'docs/index.html'), 'utf8');

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

async function open(opts = {}, setup) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts });
  if (setup) await setup(ctx);
  const page = await ctx.newPage();
  // Offline and codec-independent: fonts are aborted; the video request is left pending
  // (an aborted video fires 'error', which correctly switches to native controls).
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.route(/promo-16x9\.mp4/, () => {});
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  return { ctx, page };
}

// Installed before any page script runs, so the page's own first play() call is stubbed too.
const fakeMedia = (playResult) => (ctx) => ctx.addInitScript((result) => {
  const state = new WeakMap();
  Object.defineProperty(HTMLMediaElement.prototype, 'paused', { configurable: true, get() { return state.get(this) ?? true; } });
  HTMLMediaElement.prototype.play = function () {
    if (result === 'reject') return Promise.reject(new DOMException('blocked', 'NotAllowedError'));
    state.set(this, false); this.dispatchEvent(new Event('play')); return Promise.resolve();
  };
  HTMLMediaElement.prototype.pause = function () { state.set(this, true); this.dispatchEvent(new Event('pause')); };
}, playResult);

async function tabTo(page, selector, max = 40) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab');
    if (await page.evaluate((sel) => document.activeElement?.matches(sel), selector)) return true;
  }
  return false;
}

test('motion allowed: Pause/Play button reached with Tab and toggled with Enter', async () => {
  const { ctx, page } = await open({}, fakeMedia('resolve'));
  const btn = page.locator('.reel-toggle');
  await btn.waitFor({ state: 'visible' });
  assert.equal(await page.evaluate(() => document.getElementById('reel').controls), false, 'native controls replaced by the toggle');
  assert.equal((await btn.textContent()).trim(), 'Pause video');
  assert.ok(await tabTo(page, '.reel-toggle'), 'Tab reaches the toggle');
  const ring = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  assert.notEqual(ring, 'none', 'visible focus ring');
  await page.keyboard.press('Enter');
  assert.equal((await btn.textContent()).trim(), 'Play video');
  assert.equal(await page.evaluate(() => document.getElementById('reel').paused), true);
  await page.keyboard.press('Enter');
  assert.equal((await btn.textContent()).trim(), 'Pause video');
  await ctx.close();
});

test('play() rejected: native controls come back, toggle hidden', async () => {
  const { ctx, page } = await open({}, fakeMedia('reject'));
  await page.waitForFunction(() => document.getElementById('reel').controls === true);
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.reel-toggle')).display), 'none');
  await ctx.close();
});

test('play() rejected after a click on the toggle: focus moves to the video', async () => {
  const { ctx, page } = await open({}, async (c) => {
    await fakeMedia('resolve')(c);
    await c.addInitScript(() => { window.__failNext = () => { HTMLMediaElement.prototype.play = () => Promise.reject(new Error('stalled')); }; });
  });
  const btn = page.locator('.reel-toggle');
  await btn.waitFor({ state: 'visible' });
  await btn.focus();
  await page.keyboard.press('Enter'); // pause
  await page.evaluate(() => window.__failNext());
  await page.keyboard.press('Enter'); // play fails
  await page.waitForFunction(() => document.getElementById('reel').controls === true);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'reel', 'focus is not lost to <body>');
  await ctx.close();
});

test('reduced motion: no autoplay, native controls, no custom toggle', async () => {
  const { ctx, page } = await open({ reducedMotion: 'reduce' });
  const state = await page.evaluate(() => {
    const v = document.getElementById('reel');
    return { controls: v.controls, autoplay: v.autoplay, toggle: getComputedStyle(document.querySelector('.reel-toggle')).display };
  });
  assert.deepEqual(state, { controls: true, autoplay: false, toggle: 'none' });
  await ctx.close();
});

test('no JS: script-only controls are not shown, the hint and image stay', async () => {
  const { ctx, page } = await open({ javaScriptEnabled: false });
  const shown = await page.evaluate(() => ({
    copy: [...document.querySelectorAll('.copy')].map((b) => getComputedStyle(b).display),
    fieldsets: [...document.querySelectorAll('.controls fieldset')].map((f) => getComputedStyle(f).display),
    hint: getComputedStyle(document.querySelector('.controls p')).display,
    image: getComputedStyle(document.getElementById('studio-img')).display,
    videoControls: document.getElementById('reel').controls,
    toggle: getComputedStyle(document.querySelector('.reel-toggle')).display,
  }));
  assert.equal(shown.videoControls, true, 'video has native controls without JS');
  assert.equal(shown.toggle, 'none');
  assert.ok(shown.fieldsets.length > 0, 'fieldsets exist');
  assert.ok(shown.copy.length > 0 && shown.copy.every((d) => d === 'none'), `copy buttons: ${shown.copy}`);
  assert.ok(shown.fieldsets.every((d) => d === 'none'), `fieldsets: ${shown.fieldsets}`);
  assert.notEqual(shown.hint, 'none');
  assert.notEqual(shown.image, 'none');
  await ctx.close();
});

for (const width of [320, 375, 640, 1280]) {
  test(`${width}px: install commands fully visible, no page overflow`, async () => {
    const { ctx, page } = await open({ viewport: { width, height: 900 } });
    const m = await page.evaluate(() => ({
      pres: [...document.querySelectorAll('.install pre')].map((p) => p.scrollWidth - p.clientWidth),
      page: document.documentElement.scrollWidth - window.innerWidth,
    }));
    assert.ok(m.pres.every((d) => d <= 1), `install pre hidden overflow: ${m.pres}`);
    assert.ok(m.page <= 0, `page overflows by ${m.page}px`);
    await ctx.close();
  });
}

for (const width of [320, 375, 640]) {
  test(`${width}px: every nav link stays visible and at least 44px tall`, async () => {
    const { ctx, page } = await open({ viewport: { width, height: 800 } });
    const bad = await page.evaluate(() => [...document.querySelectorAll('header nav a')]
      .map((a) => [a.textContent.trim(), a.getBoundingClientRect()])
      .filter(([, r]) => r.width === 0 || r.height < 44 || r.left < 0 || r.right > window.innerWidth)
      .map(([t, r]) => `${t} ${Math.round(r.left)}..${Math.round(r.right)} h${Math.round(r.height)}`));
    assert.deepEqual(bad, []);
    await ctx.close();
  });
}

test('1280px: nav links are at least 44px tall', async () => {
  const { ctx, page } = await open();
  const small = await page.evaluate(() => [...document.querySelectorAll('header nav a')]
    .map((a) => [a.textContent.trim(), a.getBoundingClientRect().height]).filter(([, h]) => h < 44));
  assert.deepEqual(small, []);
  await ctx.close();
});

test('copy: result is announced in a polite live region', async () => {
  for (const [grant, expected] of [[true, /^Copied the install commands$/], [false, /selected/i]]) {
    const { ctx, page } = await open({}, async (c) => {
      if (grant) await c.grantPermissions(['clipboard-read', 'clipboard-write']);
    });
    if (!grant) await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('denied')); });
    await page.locator('.copy').first().click();
    const live = page.locator('[aria-live="polite"]');
    assert.equal(await live.count(), 1, 'one polite live region');
    await page.waitForFunction(() => document.querySelector('[aria-live="polite"]').textContent.trim() !== '');
    assert.match(await live.textContent(), expected);
    const box = await live.boundingBox();
    assert.ok(!box || (box.width <= 1 && box.height <= 1), 'live region is visually hidden');
    if (!grant) assert.match(await page.evaluate(() => getSelection().toString()), /plugin marketplace add/, 'commands selected on failure');
    await ctx.close();
  }
});

test('static markup: balanced h1, named figures, readable swatch label, honest lede', () => {
  const m = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
  assert.ok(m, 'page has an h1');
  const h1 = m[1];
  assert.ok(!/<br/i.test(h1), 'h1 has no forced <br>');
  assert.match(html, /\.hero h1 \{[^}]*text-wrap: balance/);
  for (const cls of ['flow', 'term']) {
    assert.match(html, new RegExp(`<div class="${cls}" role="figure"[^>]*aria-label="[^"]+"`), `.${cls} is a named figure`);
  }
  const label = html.match(/<label for="bg-brand">([\s\S]*?)<\/label>/)[1].replace(/<[^>]+>/g, '').trim();
  assert.ok(!/^#?[0-9a-f]{6}$/i.test(label) && /brand/i.test(label), `swatch label reads "${label}"`);
  assert.ok(!/Every scene traces back/.test(html), 'lede does not overclaim');
});

test('abort of a pending play (Pause pressed while loading) keeps the toggle', async () => {
  const { ctx, page } = await open({}, (c) => c.addInitScript(() => {
    HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('interrupted by pause()', 'AbortError'));
  }));
  await page.waitForTimeout(200);
  const s = await page.evaluate(() => ({ controls: document.getElementById('reel').controls, toggle: getComputedStyle(document.querySelector('.reel-toggle')).display }));
  assert.equal(s.controls, false, 'native controls stay replaced');
  assert.notEqual(s.toggle, 'none', 'toggle still shown');
  await ctx.close();
});

test('code boxes that scroll sideways can be focused; copy buttons and footer link are 44px', async () => {
  const { ctx, page } = await open({ viewport: { width: 320, height: 800 } });
  const r = await page.evaluate(() => ({
    unfocusable: [...document.querySelectorAll('.flow, .term')].filter((e) => e.scrollWidth > e.clientWidth && e.tabIndex < 0).map((e) => e.className),
    small: [...document.querySelectorAll('.copy, footer a')].map((e) => [e.textContent.trim().slice(0, 20), e.getBoundingClientRect().height]).filter(([, h]) => h < 44),
    liveInMain: !!document.querySelector('main [aria-live="polite"]'),
  }));
  assert.deepEqual(r.unfocusable, []);
  assert.deepEqual(r.small, []);
  assert.ok(r.liveInMain, 'live region is inside <main>');
  await ctx.close();
});

test('repeat copy is announced again (cleared, then set in a later task)', async () => {
  const { ctx, page } = await open({}, (c) => c.grantPermissions(['clipboard-read', 'clipboard-write']));
  await page.evaluate(() => {
    window.__log = [];
    const el = document.getElementById('copy-status');
    new MutationObserver(() => window.__log.push([el.textContent, performance.now()]))
      .observe(el, { childList: true, characterData: true, subtree: true });
  });
  for (let i = 0; i < 2; i++) { await page.locator('.copy').first().click(); await page.waitForTimeout(250); }
  const log = await page.evaluate(() => window.__log);
  const sets = log.filter(([t]) => t);
  assert.equal(sets.length, 2, `announcements: ${JSON.stringify(log)}`);
  // Screen readers merge a clear and a set made in the same frame; require a real gap.
  // The first click starts from an empty region; the repeat click is the one that can be merged.
  const at = sets[1][1];
  const clear = [...log].reverse().find(([text, when]) => !text && when <= at);
  assert.ok(clear, 'the repeat click clears the region first');
  assert.ok(at - clear[1] >= 50, `repeat message set ${Math.round(at - clear[1])}ms after the clear`);
  await ctx.close();
});

test('studio image alt never reads a hex code', async () => {
  const { ctx, page } = await open();
  await page.locator('label[for="bg-brand"]').click();
  await page.waitForFunction(() => /dark green/.test(document.getElementById('studio-img').alt), null, { timeout: 3000 }).catch(() => {});
  const alt = await page.evaluate(() => document.getElementById('studio-img').alt);
  assert.ok(!/#[0-9a-f]{6}/i.test(alt), alt);
  await ctx.close();
});

test('visually-hidden text takes no visible space', async () => {
  const { ctx, page } = await open();
  const boxes = await page.evaluate(() => [...document.querySelectorAll('.visually-hidden')]
    .map((e) => { const r = e.getBoundingClientRect(); return [e.id || e.textContent.trim(), r.width, r.height]; }));
  assert.ok(boxes.length >= 2, 'swatch suffix and live region use it');
  assert.deepEqual(boxes.filter(([, w, h]) => w > 1 || h > 1), []);
  await ctx.close();
});

test('no-js class is swapped only by the main script, after handlers attach', () => {
  const headScripts = (html.slice(0, html.indexOf('</head>')).match(/<script(?![^>]*ld\+json)[^>]*>[\s\S]*?<\/script>/g) || []).join('');
  assert.ok(!/no-js/.test(headScripts), 'no early class swap in <head>');
  const script = html.slice(html.lastIndexOf('<script>'));
  assert.ok(script.indexOf("addEventListener('change', update)") < script.indexOf('no-js'), 'swap comes after the listeners');
});
