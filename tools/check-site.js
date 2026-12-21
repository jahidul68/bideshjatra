// Quick health check for the whole site. Run from the repo folder:  node tools/check-site.js
// Checks that every data file loads, the manifest is valid JSON, and every local file
// that a page links to (src= / href=) really exists. Exits with 1 if anything is wrong.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const problems = [];

// 1. Data files must load without errors.
global.window = {};
for (const f of ['data.js', 'data-en.js', 'agencies.js', 'map-geo.js', 'porashona/data-study.js', 'porashona/data-study-en.js']) {
  try { require(path.join(ROOT, f)); }
  catch (e) { problems.push(`${f}: does not load — ${e.message}`); }
}
if (!window.APP_DATA) problems.push('data.js: window.APP_DATA is missing');

// 2. Manifest must be valid JSON and its icons must exist.
try {
  const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  for (const icon of m.icons || [])
    if (!fs.existsSync(path.join(ROOT, icon.src))) problems.push(`manifest: icon ${icon.src} not found`);
} catch (e) { problems.push(`manifest.webmanifest: ${e.message}`); }

// 3. Every local src/href in the HTML pages must point to a real file.
// (plus a sample of the pages that tools/build-pages.js makes)
const pages = ['index.html', '404.html', 'kaj/index.html', 'porashona/index.html',
  'desh/index.html', 'desh/saudi/index.html', 'agency/index.html', 'agency/a/index.html', 'porashona/uk/index.html',
  'dalal-chenar-upay/index.html', 'about/index.html', 'privacy/index.html'];
for (const page of pages) {
  const file = path.join(ROOT, page);
  if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, 'utf8');
  for (const [, ref] of html.matchAll(/\b(?:src|href)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|tel:|#|data:|javascript:)/.test(ref) || ref.includes('${')) continue;
    const clean = ref.split(/[?#]/)[0];
    if (!clean) continue;
    const target = clean.startsWith('/')
      ? path.join(ROOT, clean)
      : path.join(path.dirname(file), clean);
    const ok = fs.existsSync(target) &&
      (!fs.statSync(target).isDirectory() || fs.existsSync(path.join(target, 'index.html')));
    if (!ok) problems.push(`${page}: link to "${ref}" — file not found`);
  }
  // the link-preview picture must exist too (tools/build-og.js draws them)
  for (const [, img] of html.matchAll(/property="og:image" content="https:\/\/dalalnaki\.com(\/[^"]+)"/g))
    if (!fs.existsSync(path.join(ROOT, img))) problems.push(`${page}: preview picture ${img} not found (run node tools/build-og.js)`);
}

// 4. Every country must have a flag picture.
const home = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const flagMap = (home.match(/const FLAG_CODE = (\{[^;]*\});/) || [])[1];
if (flagMap && window.APP_DATA) {
  const FLAG_CODE = Function('return ' + flagMap)();
  for (const c of window.APP_DATA.COUNTRIES || []) {
    const code = FLAG_CODE[c.id];
    if (!code) problems.push(`index.html: country "${c.id}" has no entry in FLAG_CODE`);
    else if (!fs.existsSync(path.join(ROOT, 'flags', code + '.png'))) problems.push(`flags/${code}.png not found (for "${c.id}")`);
  }
}
for (const c of window.STUDY_DATA?.COUNTRIES || []) {
  if (c.flag && !fs.existsSync(path.join(ROOT, 'porashona', c.flag)))
    problems.push(`porashona/data-study.js: flag ${c.flag} not found (for "${c.id}")`);
}

// 5. Every source id that data.js points to (source: / extra: [...]) must exist in SOURCES,
//    so no fee or update shows a broken "source" link.
if (window.APP_DATA?.SOURCES) {
  const ids = new Set(Object.keys(window.APP_DATA.SOURCES));
  const walk = (o, where) => {
    if (Array.isArray(o)) return o.forEach((x, i) => walk(x, `${where}[${i}]`));
    if (!o || typeof o !== 'object') return;
    for (const [k, v] of Object.entries(o)) {
      if (k === 'source' && typeof v === 'string' && !ids.has(v))
        problems.push(`data.js: ${where}.source "${v}" is not in SOURCES`);
      if (k === 'extra' && Array.isArray(v))
        for (const s of v) if (!ids.has(s)) problems.push(`data.js: ${where}.extra "${s}" is not in SOURCES`);
      if (k !== 'SOURCES') walk(v, where ? `${where}.${k}` : k);
    }
  };
  walk(window.APP_DATA, '');
}

// 6. Every page in sitemap.xml must exist, and its lastmod must be a real date.
try {
  const sm = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  for (const [, loc] of sm.matchAll(/<loc>https:\/\/dalalnaki\.com(\/[^<]*)<\/loc>/g)) {
    const file = path.join(ROOT, loc, loc.endsWith('/') ? 'index.html' : '');
    if (!fs.existsSync(file)) problems.push(`sitemap.xml: ${loc} has no page`);
  }
  for (const [, d] of sm.matchAll(/<lastmod>([^<]*)<\/lastmod>/g))
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || isNaN(Date.parse(d))) problems.push(`sitemap.xml: bad lastmod "${d}"`);
} catch (e) { problems.push(`sitemap.xml: ${e.message}`); }

// 7. News items need a real date (not in the future), a Bangla title, an outlet and an https link,
//    and no story should be listed twice.
{
  const seen = new Set(), tomorrow = Date.now() + 864e5;
  (window.APP_DATA?.NEWS || []).forEach((n, i) => {
    const at = `data.js: NEWS[${i}]`;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(n.date || '') || isNaN(Date.parse(n.date))) problems.push(`${at} has a bad date "${n.date}"`);
    else if (Date.parse(n.date) > tomorrow) problems.push(`${at} is dated in the future (${n.date})`);
    if (!n.title) problems.push(`${at} has no title`);
    else if (!/[\u0980-\u09FF]/.test(n.title)) problems.push(`${at} needs a Bangla title (put the English headline in data-en.js)`);
    if (!n.outlet) problems.push(`${at} has no outlet`);
    if (!/^https:\/\//.test(n.url || '')) problems.push(`${at} needs an https:// link`);
    else if (seen.has(n.url)) problems.push(`${at} repeats a story already listed (${n.url})`);
    seen.add(n.url);
  });
}

if (problems.length) {
  console.log(`${problems.length} problem(s) found:\n`);
  for (const p of problems) console.log('  ✗ ' + p);
  process.exit(1);
}
console.log('Site check passed. 👍');
