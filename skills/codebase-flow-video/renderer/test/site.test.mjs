// Keeps the launch site's SEO metadata in step with the plugin manifest.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const SITE = 'https://faizankhan789.github.io/codebase-flow-video/';

const plugin = JSON.parse(read('.claude-plugin/plugin.json'));
const html = existsSync(path.join(ROOT, 'docs/index.html')) ? read('docs/index.html') : '';

const meta = (attr, key) => {
  const m = html.match(new RegExp(`<meta\\s+${attr}="${key}"\\s+content="([^"]*)"`, 'i'));
  return m ? m[1] : null;
};
const jsonLd = () => {
  const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(m, 'docs/index.html has a JSON-LD block');
  return JSON.parse(m[1]);
};

test('site JSON-LD version matches plugin.json', () => {
  const ld = jsonLd();
  assert.ok([].concat(ld['@type']).includes('SoftwareApplication'), 'JSON-LD type');
  assert.equal(ld.softwareVersion, plugin.version,
    `site softwareVersion ${ld.softwareVersion} != plugin.json ${plugin.version}`);
  assert.equal(ld.url, SITE);
});

test('canonical, og:url, sitemap and robots agree on the site URL', () => {
  const canon = html.match(/<link rel="canonical" href="([^"]+)"/);
  assert.equal(canon && canon[1], SITE, 'canonical');
  assert.equal(meta('property', 'og:url'), SITE, 'og:url');
  assert.ok(read('docs/sitemap.xml').includes(`<loc>${SITE}</loc>`), 'sitemap loc');
  assert.ok(read('docs/robots.txt').split('\n').includes(`Sitemap: ${SITE}sitemap.xml`), 'robots Sitemap');
  assert.equal(plugin.homepage, SITE, 'plugin.json homepage');
});

test('head is complete: description length, absolute og:image, one h1', () => {
  const d = meta('name', 'description');
  assert.ok(d && d.length >= 70 && d.length <= 160, `description length ${d && d.length}`);
  assert.match(d, /Claude Code plugin/);
  const img = meta('property', 'og:image');
  assert.equal(img, `${SITE}og.png`, 'og:image absolute');
  assert.equal(meta('name', 'twitter:card'), 'summary_large_image');
  assert.equal(meta('name', 'twitter:image'), img, 'twitter:image matches og:image');
  assert.equal(jsonLd().image, img, 'JSON-LD image matches og:image');
  const png = readFileSync(path.join(ROOT, 'docs', img.slice(SITE.length)));
  assert.equal(Number(meta('property', 'og:image:width')), png.readUInt32BE(16), 'og:image:width');
  assert.equal(Number(meta('property', 'og:image:height')), png.readUInt32BE(20), 'og:image:height');
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, 'exactly one h1');
});

test('og.png is a 1280x640 PNG and crawler files exist', () => {
  const buf = readFileSync(path.join(ROOT, 'docs/og.png'));
  assert.equal(buf.toString('hex', 0, 8), '89504e470d0a1a0a', 'PNG signature');
  assert.equal(buf.readUInt32BE(16), 1280);
  assert.equal(buf.readUInt32BE(20), 640);
  assert.ok(existsSync(path.join(ROOT, 'docs/.nojekyll')), '.nojekyll');
  assert.match(read('docs/llms.txt'), /^# codebase-flow-video/);
  const linked = [...html.matchAll(/<link rel="(?:icon|apple-touch-icon|sitemap|alternate)"[^>]*href="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(linked.length >= 4, 'icon, touch icon, sitemap and llms.txt are linked');
  for (const href of linked) assert.ok(existsSync(path.join(ROOT, 'docs', href)), `docs/${href} exists`);
});

test('every manifest carries the plugin.json version', () => {
  const market = JSON.parse(read('.claude-plugin/marketplace.json'));
  const pkg = JSON.parse(read('skills/codebase-flow-video/renderer/package.json'));
  assert.equal(market.plugins[0].version, plugin.version, 'marketplace.json');
  assert.equal(pkg.version, plugin.version, 'renderer/package.json');
});

test('README intro uses the search phrases', () => {
  const intro = read('README.md').split('\n\n').find((para) => para.startsWith('`codebase-flow-video` is')) || '';
  for (const p of ['Claude Code plugin', 'Claude Code skill', 'codebase explainer video']) {
    assert.ok(intro.includes(p), `README intro mentions "${p}"`);
  }
});
