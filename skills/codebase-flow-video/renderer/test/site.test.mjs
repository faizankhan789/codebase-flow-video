// Keeps the launch site's SEO metadata in step with the plugin manifest.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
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

const pngSize = (rel) => {
  const buf = readFileSync(path.join(ROOT, rel));
  assert.equal(buf.toString('hex', 0, 8), '89504e470d0a1a0a', `${rel} is a PNG`);
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
};

test('plugin icon is a 256x256 PNG; icon sizes match their links', () => {
  assert.ok(plugin.icon, 'plugin.json has an icon');
  assert.deepEqual(pngSize(plugin.icon), [256, 256]);
  assert.deepEqual(pngSize('docs/favicon-32.png'), [32, 32]);
  assert.deepEqual(pngSize('docs/apple-touch-icon.png'), [180, 180]);
});

test('README: the logo is the single h1, dark source maps to the dark logo', () => {
  const readme = read('README.md');
  assert.equal((readme.match(/^# /gm) || []).length, 0, 'no markdown h1 besides the logo');
  const h1 = readme.match(/^<h1[^>]*>([\s\S]*?)<\/h1>/);
  assert.ok(h1, 'README starts with an <h1>');
  assert.match(h1[1], /<source media="\(prefers-color-scheme: dark\)" srcset="https:\/\/raw\.githubusercontent\.com\/[^"]+\/assets\/logo-dark\.png">/);
  assert.match(h1[1], /<img src="https:\/\/raw\.githubusercontent\.com\/[^"]+\/assets\/logo-light\.png" alt="codebase-flow-video"/);
  const badge = readme.match(/badge\/renderer-(\d+\.\d+\.\d+)-/);
  assert.equal(badge && badge[1], plugin.version, 'README version badge matches plugin.json');
  for (const anchor of [...readme.matchAll(/<a href="#([\w-]+)"/g)].map((m) => m[1])) {
    const ids = [...readme.matchAll(/^#{2,3} (.+)$/gm)].map((m) => m[1].toLowerCase().replace(/[^\w\s-]/g, '').trim().replace(/\s/g, '-'));
    assert.ok(ids.includes(anchor), `README nav link #${anchor} has a matching heading`);
  }
  for (const f of ['assets/logo-light.png', 'assets/logo-dark.png']) {
    const [w, h] = pngSize(f);
    assert.ok(w > h * 3, `${f} is a wide lockup (${w}x${h})`);
  }
});

const svgInner = (svg) => svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');

test('nav mark and favicon are generated from the same markSvg()', async () => {
  const { markSvg } = await import(path.join(ROOT, 'assets/brand/render.mjs'));
  const small = svgInner(markSvg({ size: 64, small: true }));
  const nav = html.match(/<a class="brand"[^>]*>\s*(<svg[\s\S]*?<\/svg>)/);
  assert.ok(nav, 'nav has an svg mark');
  assert.match(nav[1], /aria-hidden="true"/);
  assert.equal(svgInner(nav[1]), small, 'nav mark matches markSvg({ small: true })');
  assert.equal(svgInner(read('docs/favicon.svg').trim()), small, 'favicon.svg matches markSvg({ small: true })');
});

// Long-tail search phrases. Each one was fact-checked against SKILL.md and the references.
const PHRASES = [
  'Claude Code plugin', 'Claude Code skill', 'codebase explainer video', 'code walkthrough video',
  'explain a codebase', 'understand a new codebase', 'onboard new developers', 'codebase visualization',
  'software architecture video', 'turn a GitHub repo into a video', 'GitLab', 'website to video',
  'product launch video', 'multi-agent workflow', 'LangGraph', 'CrewAI', 'RAG pipeline', 'ETL pipeline',
  'data pipeline animation', 'animated flowchart', 'LinkedIn video', 'non-technical stakeholders',
  'tree-sitter code graph', 'Agent Skills', 'SVG and transparent PNG',
];
const LLMS_CORE = ['Claude Code plugin', 'Claude Code skill', 'codebase explainer video', 'onboard new developers', 'non-technical stakeholders', 'Agent Skills'];
const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Whole-phrase, case-insensitive: "Claude Code skills" does not count as "Claude Code skill".
const count = (text, p) => (text.match(new RegExp(`(?<![\\w-])${esc(p)}(?![\\w-])`, 'gi')) || []).length;
const norm = (k) => k.toLowerCase().replace(/[-\s]+/g, ' ').trim();

test('phrase matching is whole-phrase', () => {
  assert.equal(count('Claude Code skills', 'Claude Code skill'), 0);
  assert.equal(count('a multi-agent workflows', 'multi-agent workflow'), 0);
  assert.equal(count('Use the Claude Code skill.', 'claude code skill'), 1);
});

test('every phrase is in the README and the site JSON-LD; llms.txt has the core set', () => {
  const readme = read('README.md');
  assert.deepEqual(PHRASES.filter((p) => count(readme, p) === 0), [], 'README is missing phrases');
  const ldKeywords = jsonLd().keywords.split(',').map((k) => k.trim());
  assert.deepEqual(PHRASES.filter((p) => !ldKeywords.some((k) => norm(k) === norm(p))), [], 'JSON-LD keywords missing phrases');
  const llms = read('docs/llms.txt');
  assert.deepEqual(LLMS_CORE.filter((p) => count(llms, p) === 0), [], 'llms.txt is missing core phrases');
  assert.equal(meta('name', 'keywords'), null, 'no meta keywords tag (ignored by Google, a spam signal elsewhere)');
});

test('no keyword stuffing anywhere', () => {
  // The head repeats one description across og/twitter/JSON-LD by design; judge the visible page body.
  const body = html.slice(html.indexOf('<body'));
  const surfaces = { 'README.md': read('README.md'), 'docs/llms.txt': read('docs/llms.txt'), 'docs/index.html body': body };
  for (const [name, text] of Object.entries(surfaces)) {
    const stuffed = PHRASES.filter((p) => count(text, p) > 4);
    assert.deepEqual(stuffed, [], `${name} repeats: ${stuffed.join(', ')}`);
  }
  for (const [name, list] of [['plugin.json keywords', plugin.keywords], ['JSON-LD keywords', jsonLd().keywords.split(',')]]) {
    assert.ok(list.length <= 30, `${name}: ${list.length} (cap 30)`);
    assert.equal(new Set(list.map(norm)).size, list.length, `${name}: duplicates after normalising case and hyphens`);
  }
});

test('worldwide indexing: one IndexNow key file, en_US locale, no hreflang', () => {
  const keys = readdirSync(path.join(ROOT, 'docs')).filter((f) => /^[0-9a-f]{32}\.txt$/.test(f));
  assert.equal(keys.length, 1, `exactly one IndexNow key file in docs/ (found ${keys.length})`);
  assert.equal(read(`docs/${keys[0]}`).trim(), keys[0].slice(0, -4), 'key file content equals its name');
  assert.equal(meta('property', 'og:locale'), 'en_US');
  assert.ok(!/hreflang/i.test(html), 'no hreflang without real translations');
});

test('every install command on the page equals the README install block', () => {
  const readme = read('README.md').match(/## Install\s+```bash\n([\s\S]*?)```/);
  assert.ok(readme, 'README has a bash install block');
  const want = readme[1].trim().split('\n').map((l) => l.trim());
  const pres = [...html.matchAll(/<pre id="(cmd\d*)">([\s\S]*?)<\/pre>/g)];
  const copies = [...html.matchAll(/data-copy="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(pres.length >= 2, 'both install boxes found');
  assert.deepEqual(copies.sort(), pres.map((m) => m[1]).sort(), 'every Copy button targets an install box');
  for (const [, id, body] of pres) {
    const got = body.replace(/<span>&gt; <\/span>/g, '').replace(/<[^>]+>/g, '').trim().split('\n').map((l) => l.trim());
    assert.deepEqual(got, want, `#${id} differs from the README`);
  }
});

test('JSON-LD description equals the meta description; sitemap has no hand-typed lastmod', () => {
  assert.equal(jsonLd().description, meta('name', 'description'));
  assert.ok(!/<lastmod>/.test(read('docs/sitemap.xml')), 'a lastmod nobody updates goes stale; leave it out');
});

test('hero video has a captions track; brand link is not an empty fragment', () => {
  const v = html.match(/<video id="reel"[\s\S]*?<\/video>/);
  assert.ok(v, 'hero video');
  const t = v[0].match(/<track kind="captions" src="([^"]+)" srclang="en" label="[^"]+">/);
  assert.ok(t, 'captions track');
  const vtt = read(path.join('docs', t[1]));
  assert.match(vtt, /^WEBVTT\n/);
  assert.match(vtt, /\d\d:\d\d\.\d{3} --> \d\d:\d\d\.\d{3}\n\S/, 'at least one cue');
  assert.ok(!/<a class="brand" href="#">/.test(html), 'brand link should name a target (#top)');
});

test('every line in the example terminal is a line render.mjs really prints', () => {
  const block = html.match(/<div class="term"[^>]*>([\s\S]*?)\n\s*<\/div>\n/);
  assert.ok(block, 'terminal block');
  assert.match(block[0], /aria-label="[^"]*real output[^"]*shortened/i, 'labelled as real, shortened output');
  const text = (s) => s.replace(/<[^>]+>/g, '').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const lines = [];
  for (const [, cls, body] of block[1].matchAll(/<div( class="dim")?>([\s\S]*?)<\/div>/g)) {
    const t = text(body);
    if (cls && /^\s{2,}/.test(t) && lines.length) lines[lines.length - 1] += ' ' + t.trim(); // wrapped continuation
    else lines.push(t);
  }
  const [cmd, ...out] = lines;
  assert.match(cmd, /^\$ node render\.mjs \S+\.json/);
  const src = read('skills/codebase-flow-video/renderer/render.mjs');
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const templates = [...src.matchAll(/console\.log\(`([^`]+)`\)/g)].map((m) =>
    new RegExp('^' + m[1].split(/\$\{[^}]*\}/).map(esc).join('.+') + '$'));
  assert.ok(out.length >= 5, 'shows several output lines');
  for (const line of out) {
    // "…" marks a trimmed path prefix; it stands for any text the template fills in.
    assert.ok(templates.some((re) => re.test(line.replace(/…/g, '/x'))), `not a render.mjs output line: ${line}`);
  }
});
