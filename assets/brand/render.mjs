// Renders the brand images from HTML with the renderer's own Playwright.
//   node assets/brand/render.mjs
// Writes:
//   assets/logo-light.png, assets/logo-dark.png, assets/icon.png
//   assets/icon-square.png (full bleed, for platforms that apply their own mask)
//   docs/og.png, docs/favicon.svg, docs/favicon-32.png, docs/apple-touch-icon.png
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(path.join(ROOT, 'skills/codebase-flow-video/renderer/package.json'));

const INK = '#0E1324', BLUE = '#2D5BFF', MARK = '#FFE680', SLATE = '#556079', MIST = '#F2F4F8';

// The mark: two code nodes flowing into a play triangle.
export function markSvg({ size = 64, ground = INK, edge = 'none', radius = 15, link = '#56627F', small = false } = {}) {
  if (small) {
    // 16-32px: thicker, lighter links and bigger dots so nothing blurs away.
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">`
      + `<rect width="64" height="64" rx="14" fill="${ground}"/>`
      + `<path d="M15 18L32 32M15 46L32 32" stroke="#8D97B5" stroke-width="6.5" stroke-linecap="round" fill="none"/>`
      + `<circle cx="15" cy="18" r="8" fill="${MARK}"/>`
      + `<circle cx="15" cy="46" r="8" fill="#FFFFFF"/>`
      + `<path d="M31 17L54 32L31 47Z" fill="${BLUE}" stroke="${BLUE}" stroke-width="5" stroke-linejoin="round"/>`
      + `</svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">`
    + (edge === 'none'
      ? `<rect width="64" height="64" rx="${radius}" fill="${ground}"/>`
      : `<rect x="0.5" y="0.5" width="63" height="63" rx="${radius}" fill="${ground}" stroke="${edge}"/>`)
    + `<path d="M17 21L31 32M17 43L31 32" stroke="${link}" stroke-width="3.5" stroke-linecap="round" fill="none"/>`
    + `<circle cx="17" cy="21" r="5.2" fill="${MARK}"/>`
    + `<circle cx="17" cy="43" r="5.2" fill="#FFFFFF"/>`
    + `<path d="M31 21.5L48.5 32L31 42.5Z" fill="${BLUE}" stroke="${BLUE}" stroke-width="4.5" stroke-linejoin="round"/>`
    + `</svg>`;
}

const FONT = '<link href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@500;700;800&display=swap" rel="stylesheet">';
const page = (body, css = '') => `<!doctype html><html><head><meta charset="utf-8">${FONT}<style>
  html,body{margin:0;background:transparent;font-family:"Schibsted Grotesk",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
  ${css}</style></head><body>${body}</body></html>`;

function lockup(dark) {
  const mark = dark ? markSvg({ size: 132, ground: '#182039', edge: '#2B3658', link: '#6B7799' }) : markSvg({ size: 132 });
  return page(`<div class="l">${mark}<span>codebase-flow-video</span></div>`, `
    .l{display:inline-flex;align-items:center;gap:30px;padding:14px 18px}
    span{white-space:nowrap;font-weight:700;font-size:64px;letter-spacing:-.035em;color:${dark ? '#F4F6FB' : INK}}`);
}

function og() {
  const img = (f) => 'data:image/jpeg;base64,' + readFileSync(path.join(ROOT, 'docs/assets', f)).toString('base64');
  // Sized for feeds that show the card about 400-550px wide: few words, all large.
  return page(`<main>
    <div class="brand">${markSvg({ size: 64 })}<b>codebase-flow-video</b></div>
    <h1>Your codebase, explained in one video.</h1>
    <p>A Claude Code plugin</p>
    <figure class="wide"><img src="${img('scenes/white/agents.jpg')}" alt=""></figure>
    <figure class="square"><img src="${img('formats/white-1x1.jpg')}" alt=""></figure>
    <figure class="tall"><img src="${img('formats/white-9x16.jpg')}" alt=""></figure>
  </main>`, `
    body{width:1280px;height:640px;background:#fff;overflow:hidden}
    main{position:relative;width:1280px;height:640px;padding:64px 0 0 72px;box-sizing:border-box}
    .brand{display:flex;align-items:center;gap:18px;font-size:34px;color:${INK}}
    .brand b{font-weight:700;letter-spacing:-.025em;white-space:nowrap}
    h1{margin:46px 0 0;width:560px;font-size:84px;line-height:.98;letter-spacing:-.05em;font-weight:800;color:${INK}}
    p{margin:30px 0 0;font-size:34px;line-height:1.2;color:${BLUE};font-weight:700;letter-spacing:-.02em}
    figure{position:absolute;margin:0;overflow:hidden;background:${MIST}}
    /* the wide frame is cropped above its caption so nothing reads as cut mid-sentence */
    .wide{left:648px;top:64px;width:560px;height:228px;border-radius:18px;box-shadow:0 0 0 1px #E3E7EF,0 24px 60px -24px rgba(14,19,36,.28)}
    .wide img{object-position:top}
    .square{left:700px;top:322px;width:240px;height:240px;border-radius:16px;box-shadow:0 0 0 5px #fff,0 0 0 6px #E3E7EF,0 20px 44px -18px rgba(14,19,36,.35)}
    .tall{left:1058px;top:236px;width:150px;height:267px;border-radius:14px;box-shadow:0 0 0 5px #fff,0 0 0 6px #E3E7EF,0 20px 44px -18px rgba(14,19,36,.35)}
    img{display:block;width:100%;height:100%;object-fit:cover}`);
}

async function shot(browser, html, out, { w, h, scale = 1, transparent = false, fit = false }) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  const p = await ctx.newPage();
  await p.setContent(html, { waitUntil: 'networkidle' });
  const fontOk = await p.evaluate(async () => {
    const faces = (await Promise.all(['500', '700', '800'].map((w) => document.fonts.load(`${w} 32px "Schibsted Grotesk"`)))).flat();
    await document.fonts.ready;
    return faces.length > 0 && faces.every((f) => f.status === 'loaded' && f.family.includes('Schibsted Grotesk'));
  });
  if (!fontOk) throw new Error('Schibsted Grotesk did not load (offline?); refusing to write off-brand images');
  await p.waitForTimeout(150);
  const target = fit ? p.locator('body > *').first() : p;
  await target.screenshot({ path: out, omitBackground: transparent });
  await ctx.close();
  console.log('wrote', path.relative(ROOT, out));
}

async function main(only) {
  const TARGETS = ['logo', 'icon', 'og'];
  const bad = only.filter((k) => !TARGETS.includes(k));
  if (bad.length) throw new Error(`unknown target ${bad.join(', ')}; use any of ${TARGETS.join(', ')}`);
  const want = (k) => !only.length || only.includes(k);
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  try {
    if (want('logo')) {
      await shot(browser, lockup(false), path.join(ROOT, 'assets/logo-light.png'), { w: 900, h: 200, scale: 2, transparent: true, fit: true });
      await shot(browser, lockup(true), path.join(ROOT, 'assets/logo-dark.png'), { w: 900, h: 200, scale: 2, transparent: true, fit: true });
    }
    if (want('icon')) {
      await shot(browser, page(markSvg({ size: 256 }), 'body{width:256px;height:256px}svg{display:block}'),
        path.join(ROOT, 'assets/icon.png'), { w: 256, h: 256, transparent: true });
      await shot(browser, page(markSvg({ size: 180, radius: 0 }), 'body{width:180px;height:180px}svg{display:block}'),
        path.join(ROOT, 'docs/apple-touch-icon.png'), { w: 180, h: 180 });
      writeFileSync(path.join(ROOT, 'docs/favicon.svg'), markSvg({ size: 64, small: true }) + '\n');
      console.log('wrote docs/favicon.svg');
      await shot(browser, page(markSvg({ size: 32, small: true }), 'body{width:32px;height:32px}svg{display:block}'),
        path.join(ROOT, 'docs/favicon-32.png'), { w: 32, h: 32, transparent: true });
      await shot(browser, page(markSvg({ size: 512, radius: 0 }), 'body{width:512px;height:512px}svg{display:block}'),
        path.join(ROOT, 'assets/icon-square.png'), { w: 512, h: 512 });
    }
    if (want('og')) await shot(browser, og(), path.join(ROOT, 'docs/og.png'), { w: 1280, h: 640 });
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) await main(process.argv.slice(2));
