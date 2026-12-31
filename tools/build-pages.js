// Builds the plain HTML pages that Google can read and people can share:
//   /desh/                one page listing every work country
//   /desh/<id>/           one page per work country (cost, rules, calculator)
//   /agency/              agency search + A–Z, /agency/<letter>/ lists, /agency/<RL>/ one page per agency
//   /porashona/<id>/      one page per study country, and /porashona/<id>/en/ in English (text from porashona/data-study-en.js)
//   /dalal-chenar-upay/   broker warning signs and myths
//   /about/, /privacy/    about and privacy pages
//   sitemap.xml
// Everything comes from data.js, agencies.js and porashona/data-study.js, so after changing those run:
//   node tools/build-pages.js
// (A GitHub Action also runs it every day and after each change to main.)
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
global.window = {};
require(path.join(ROOT, 'data.js'));
require(path.join(ROOT, 'agencies.js'));
require(path.join(ROOT, 'porashona/data-study.js'));
require(path.join(ROOT, 'porashona/data-study-en.js'));
const D = window.APP_DATA, A = window.AGENCY_LIST, S = window.STUDY_DATA;
// English study data: every Bangla text swapped for its English from data-study-en.js (missing ones stay Bangla)
const SEN = window.STUDY_DATA_EN || {};
const enS = v => Array.isArray(v) ? v.map(enS) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enS(x)]))
  : typeof v === 'string' && /[\u0980-\u09FF]/.test(v) && Object.prototype.hasOwnProperty.call(SEN, v) ? SEN[v] : v;
const S_EN = enS(S);
const SITE = 'https://dalalnaki.com';
const OUT = [];   // files written, for the sitemap

/* ---------- helpers ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const BN = '০১২৩৪৫৬৭৮৯';
const bnDigits = s => String(s).replace(/\d/g, d => BN[d]);
const bnNum = n => { n = Math.round(+n); const i = String(Math.abs(n)); const g = i.length > 3 ? i.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',') + ',' + i.slice(-3) : i; return (n < 0 ? '-' : '') + bnDigits(g); };
const taka = n => '৳' + bnNum(n);
const lakh = n => n >= 100000 ? bnDigits(String(+(n / 100000).toFixed(2))) + ' লাখ' : bnNum(n);
const MONTHS = ['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];
const bnDate = iso => { const [y, m, d] = String(iso).split('-'); if(!/^\d{4}$/.test(y) || !m) return bnDigits(iso); return (d ? bnDigits(+d) + ' ' : '') + MONTHS[+m - 1] + ' ' + bnDigits(y); };
const YEAR = (D.META.lastUpdated || '').slice(0, 4) || String(new Date().getFullYear());
const TODAY = A.date || D.META.lastUpdated;
const FLAG_CODE = {saudi:'sa',malaysia:'my',qatar:'qa',oman:'om',uae:'ae',kuwait:'kw',singapore:'sg',bahrain:'bh',jordan:'jo',maldives:'mv',lebanon:'lb',brunei:'bn',iraq:'iq',japan:'jp',russia:'ru',korea:'kr',italy:'it',romania:'ro',libya:'ly',serbia:'rs',bosnia:'ba',kosovo:'xk',moldova:'md',belarus:'by',ukraine:'ua',vietnam:'vn',laos:'la',cambodia:'kh',hongkong:'hk',mongolia:'mn',kyrgyzstan:'kg',thailand:'th',greece:'gr',portugal:'pt',croatia:'hr',hungary:'hu',northmacedonia:'mk',poland:'pl',malta:'mt',cyprus:'cy',albania:'al',uk:'gb',spain:'es',mauritius:'mu',seychelles:'sc',southafrica:'za',usa:'us',canada:'ca',brazil:'br',fiji:'fj',australia:'au'};
const flagFile = code => ['png', 'svg'].map(x => `flags/${code}.${x}`).find(f => fs.existsSync(path.join(ROOT, f)));
const flagUrl = c => { const f = FLAG_CODE[c.id] && flagFile(FLAG_CODE[c.id]); return f ? '/' + f : ''; };
const src = id => D.SOURCES[id];
const srcLine = id => { const s = src(id); return s ? `<div class="src">সূত্র: <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>${s.date ? ' · ' + bnDate(s.date) : ''}</div>` : ''; };
const ACCESS = {
  open:    ['খোলা', 'বাংলাদেশি কর্মীরা যেতে পারছেন'],
  limited: ['সীমিত / সতর্ক', 'পুরোপুরি বন্ধ নয়, কিন্তু সমস্যা বা অনিশ্চয়তা আছে'],
  closed:  ['বন্ধ', 'বাংলাদেশি কর্মী নেওয়া বন্ধ বা স্থগিত বলে প্রতিবেদন আছে'],
  unknown: ['তথ্য নেই', 'নির্ভরযোগ্য তথ্য পাওয়া যায়নি']
};
const REGION = Object.fromEntries(D.REGIONS.map(r => [r.id, r.name]));

function write(rel, html, sitemap = true){
  const file = path.join(ROOT, rel, rel.endsWith('.html') ? '' : 'index.html');
  fs.mkdirSync(path.dirname(file), {recursive: true});
  const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  if(old !== html) fs.writeFileSync(file, html);
  if(sitemap) OUT.push('/' + rel.replace(/index\.html$/, ''));
}

/* ---------- page frame ---------- */
const SW_WORK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 012-2h4a2 2 0 012 2v2M3 13h18"/></svg>';
const SW_STUDY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/><path d="M22 9v6"/></svg>';
function page({url, title, desc, h, share, image, crumbs = [], ld = [], noindex, study, lang = 'bn', alt}){
  const canon = SITE + url;
  const en = lang === 'en', L = (b, e) => en ? e : b;
  // alt: the same page in the other language. A visitor who picked that language before is sent there at once.
  const altTags = alt ? `<link rel="alternate" hreflang="${en ? 'en' : 'bn'}" href="${canon}">
<link rel="alternate" hreflang="${en ? 'bn' : 'en'}" href="${SITE + alt}">
<script>try{if(JSON.parse(localStorage.getItem("lang"))==="${en ? 'bn' : 'en'}")location.replace("${alt}"+location.hash)}catch(e){}</script>
` : '';
  const img = image || SITE + '/og/site.jpg';
  const bc = crumbs.length ? {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[[L('দালাল নাকি?', 'Dalal Naki?'),'/'], ...crumbs].map(([n, u], i) => ({'@type':'ListItem',position:i + 1,name:n,item:SITE + u}))} : null;
  const lds = [bc, ...ld].filter(Boolean).map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n');
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">\n' : ''}<link rel="canonical" href="${canon}">
${altTags}<meta name="theme-color" content="#006a4e">
<meta property="og:type" content="article">
<meta property="og:site_name" content="${L('দালাল নাকি?', 'Dalal Naki?')}">
<meta property="og:locale" content="${L('bn_BD', 'en_US')}">
<meta property="og:url" content="${canon}">
<meta property="og:title" content="${esc(title.replace(/ \| (দালাল নাকি|Dalal Naki)\?$/, ''))}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="share-text" content="${esc(share || title)}">
<link rel="icon" href="/icons/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/icons/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<script>try{var t=JSON.parse(localStorage.getItem("theme"));if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;600;700;800;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css?v=4">
${lds}
</head>
<body>
<header class="top"><div class="wrap">
  <a class="logo" href="/">দালাল নাকি<span class="q" aria-hidden="true">?</span></a>
  <a class="tl" href="${study ? '/porashona/' + L('', '?lang=en') : '/agency/'}">${study ? L('সব দেশ', 'Countries') : 'এজেন্সি যাচাই'}</a>
${alt ? `  <a class="langb" href="${alt}" data-lang="${L('en', 'bn')}" lang="${L('en', 'bn')}" aria-label="${L('Read in English', 'বাংলায় পড়ুন')}">${L('EN', 'বাংলা')}</a>
` : ''}  <button class="themeb" id="themeb" type="button" aria-label="${L('ডার্ক মোড', 'Dark mode')}"></button>
</div></header>
<div class="wrap"><nav class="sw" aria-label="${L('অংশ বদলান', 'Switch section')}"><a class="work${study ? '' : ' on'}" href="/?for=work${L('', '&lang=en')}">${SW_WORK}<span>${L('বিদেশে কাজ', 'Work abroad')}</span></a><a class="study${study ? ' on' : ''}" href="/porashona/${L('', '?lang=en')}">${SW_STUDY}<span>${L('বিদেশে পড়াশোনা', 'Study abroad')}</span></a></nav></div>
<main class="wrap">
${crumbs.length ? `<nav class="crumb" aria-label="${L('অবস্থান', 'You are here')}"><a href="/${L('', '?lang=en')}">${L('হোম', 'Home')}</a>${crumbs.map(([n, u], i) => ' › ' + (i < crumbs.length - 1 ? `<a href="${u}">${esc(n)}</a>` : esc(n))).join('')}</nav>` : ''}
${h}
<div class="adslot" data-slot="bottom"></div>
</main>
<footer class="foot"><div class="wrap">
  ${L(`<b>দালাল নাকি?</b> বিদেশে কাজ বা পড়াশোনায় যাওয়ার আগে সরকারি তথ্য যাচাই করার বিনামূল্যের সাইট। এটি সরকারি সাইট নয়; তথ্য সরকারি ওয়েবসাইট ও সংবাদপত্র থেকে নেওয়া।
  <div class="links"><a href="/?for=work">বিদেশে কাজ</a><a href="/porashona/">বিদেশে পড়াশোনা</a><a href="/desh/">সব দেশের খরচ</a><a href="/agency/">এজেন্সি যাচাই</a><a href="/dalal-chenar-upay/">দালাল চেনার উপায়</a><a href="/about/">আমাদের কথা</a><a href="/privacy/">গোপনীয়তা</a><a href="https://www.facebook.com/oye.jahidul.islam/" target="_blank" rel="noopener">যোগাযোগ (Facebook)</a><span class="em">ইমেইল: <span style="user-select:all;overflow-wrap:anywhere">jijahidul68@gmail.com</span></span></div>`,
  `<b>Dalal Naki?</b> A free site for checking official information before going abroad to work or study. This is not a government site; the information comes from government websites and newspapers.
  <div class="links"><a href="/?for=work&amp;lang=en">Work abroad</a><a href="/porashona/?lang=en">Study abroad</a><a href="/desh/">Costs by country (Bangla)</a><a href="/agency/">Agency check (Bangla)</a><a href="/about/">About (Bangla)</a><a href="/privacy/">Privacy (Bangla)</a><a href="https://www.facebook.com/oye.jahidul.islam/" target="_blank" rel="noopener">Contact (Facebook)</a><span class="em">Email: <span style="user-select:all;overflow-wrap:anywhere">jijahidul68@gmail.com</span></span></div>`)}
</div></footer>
<script src="/assets/page.js?v=3" defer></script>
</body>
</html>
`;
}
const shareBox = (label = 'এই পাতাটি পরিবার ও বন্ধুদের পাঠান', en) => `<section class="card"><h2>${label}</h2><p style="margin:0">${en ? 'When one person knows, a whole family can be saved from a broker.' : 'একজন জানলে একটি পরিবার দালালের হাত থেকে বাঁচতে পারে।'}</p>
  <div class="share"><a class="btn wa" href="#" data-share="wa">WhatsApp</a><a class="btn fb" href="#" data-share="fb">Facebook</a><a class="btn ghost" href="#" data-share="more">${en ? 'Other apps' : 'অন্য অ্যাপে'}</a><a class="btn ghost" href="#" data-share="copy">${en ? 'Copy link' : 'লিংক কপি'}</a></div></section>`;

/* ---------- work countries ---------- */
const countryTitle = c => c.cap
  ? `${c.name} যেতে কত টাকা লাগে? সরকারি খরচ ${taka(c.cap.amount)} (${bnDigits(YEAR)}) | দালাল নাকি?`
  : `${c.name} যেতে কত টাকা লাগে? ভিসা, নিয়ম ও দালালের ফাঁদ (${bnDigits(YEAR)}) | দালাল নাকি?`;
const countryDesc = c => c.cap
  ? `${c.name} কাজের ভিসায় যেতে সরকার নির্ধারিত সর্বোচ্চ খরচ ${taka(c.cap.amount)}${c.reported ? `, অথচ অনেকে দিচ্ছেন ${lakh(c.reported.min)}–${lakh(c.reported.max)} টাকা` : ''}। দালাল কত বেশি চাইছে হিসাব করুন, এজেন্সির লাইসেন্স যাচাই করুন।`
  : `${c.name} কাজে যাওয়ার আগে জানুন: ${c.access ? ACCESS[c.access.state][1] + '। ' : ''}${c.access ? c.access.note.slice(0, 90) : 'সরকারি পথ, খরচ ও দালালের ফাঁদ।'}`;

function countryPage(c){
  const url = `/desh/${c.id}/`;
  const fl = flagUrl(c);
  let h = `<section class="hero"><h1>${fl ? `<img class="flag" src="${fl}" alt="" width="56">` : ''}${esc(c.name)} যেতে কত টাকা লাগে?</h1>
  <p>${esc(REGION[c.region] || '')} · কাজের ভিসা · তথ্য হালনাগাদ ${bnDate(D.META.lastUpdated)}</p></section>`;

  if(c.cap){
    const cap = c.cap.amount, r = c.reported;
    const max = r ? r.max : cap, pc = n => Math.max(3, Math.min(100, n / max * 100));
    h += `<section class="answer"><div class="k">সরকার নির্ধারিত সর্বোচ্চ খরচ</div>
      <div class="big">${taka(cap)} <small>টাকা</small></div>
      <div class="s">${bnDigits(c.cap.year)} সালের হার অনুযায়ী। এর বেশি নেওয়া নিয়মবিরুদ্ধ।</div>
      ${r ? `<div class="bars" role="img" aria-label="সরকারি খরচ ${lakh(cap)} টাকা, মানুষ দিচ্ছেন ${lakh(r.min)} থেকে ${lakh(r.max)} টাকা">
        <div class="bar"><div class="t"><span>সরকারি সর্বোচ্চ</span><span>${lakh(cap)} টাকা</span></div><div class="tr"><div class="f" style="width:${pc(cap)}%"></div></div></div>
        <div class="bar"><div class="t"><span>মানুষ আসলে দিচ্ছেন</span><span>${lakh(r.min)}–${lakh(r.max)} টাকা</span></div><div class="tr"><div class="f r" style="margin-left:${pc(r.min)}%;width:${pc(r.max) - pc(r.min)}%"></div></div></div>
      </div>
      <div class="times">অনেকে দিচ্ছেন সরকারি খরচের <b>${bnDigits(Math.round(r.min / cap * 10) / 10)}–${bnDigits(Math.round(r.max / cap * 10) / 10)} গুণ</b>। এর বেশিরভাগই দালালের পকেটে যায়।</div>` : ''}
    </section>
    <div class="src">${srcLine(c.cap.source)}${r && r.source !== c.cap.source ? srcLine(r.source) : ''}${r && r.note ? `<div class="src">${esc(r.note)}</div>` : ''}</div>`;
    const qs = [2, 3, 4].map(k => Math.round(cap * k / 50000) * 50000);
    h += `<form class="card calc" id="calc" data-cap="${cap}" data-name="${esc(c.name)}" data-id="${esc(c.id)}" autocomplete="off">
      <h2><span class="n">৳</span>দালাল আপনার কাছে কত চাইছে?</h2>
      <label for="ask">যত টাকা চাওয়া হয়েছে লিখুন, আমরা দেখাব সরকারি খরচের চেয়ে কত বেশি:</label>
      <div class="row"><input id="ask" inputmode="decimal" placeholder="যেমন ৪.৫ লাখ"><button class="go" type="submit">দেখুন</button></div>
      <div class="quick" aria-label="দ্রুত বেছে নিন">${qs.map(q => `<button type="button" data-q="${q}">${lakh(q)}</button>`).join('')}</div>
      <div class="verdict" id="verdict" hidden aria-live="polite"></div>
    </form>`;
  } else {
    h += `<section class="answer none"><div class="k">সরকার নির্ধারিত খরচ</div><div style="font-size:22px;font-weight:800;margin:6px 0">এই দেশের জন্য সরকার এখনো আলাদা খরচ ঘোষণা করেনি</div>
      <div class="s">তাই কেউ যদি "সরকারি রেট" বলে বড় অঙ্ক চায়, সতর্ক হোন। লিখিত চুক্তি ও রসিদ ছাড়া টাকা দেবেন না।</div></section>`;
  }

  if(c.access){
    const a = c.access;
    h += `<section class="card"><h2>এখন কি যাওয়া যাচ্ছে?</h2><p style="margin:0 0 6px"><span class="pill ${esc(a.state)}">${ACCESS[a.state][0]}</span> <b>${ACCESS[a.state][1]}</b></p><p style="margin:0">${esc(a.note)}</p>${srcLine(a.source)}</section>`;
  }
  if(c.warning) h += `<div class="warn"><b>সতর্কতা:</b> ${esc(c.warning.text)}${srcLine(c.warning.source)}</div>`;
  if(c.irregular) h += `<div class="warn"><b>এই দেশ অবৈধ ও বিপজ্জনক সাগরপথের অংশ।</b> দালালের "গেম", মুক্তিপণ আর সাগরে মৃত্যুর তথ্য <a href="/#risk">এখানে দেখুন</a>। নৌকায় ইউরোপ পাঠানোর প্রস্তাব মানেই বিপদ।</div>`;

  const d = c.detail;
  if(d){
    const ul = a => `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
    h += `<section class="card"><h2>খরচে কী কী ধরা আছে</h2>`;
    if(d.latest) h += `<div class="warn"><b>সর্বশেষ অবস্থা:</b> ${esc(d.latest.text)}${srcLine(d.latest.source)}</div>`;
    if(d.covered) h += `<h3>সরকারি খরচের মধ্যে</h3>${ul(d.covered)}${d.coveredNote ? `<div class="src">${esc(d.coveredNote)}</div>` : ''}`;
    if(d.employer) h += `<h3>নিয়োগকর্তার দেওয়ার কথা (আপনার নয়)</h3>${ul(d.employer)}`;
    if(d.employerNote) h += `<div class="src">${esc(d.employerNote)}</div>`;
    if(d.routes) h += `<h3>যাওয়ার সরকার অনুমোদিত পথ</h3>${ul(d.routes)}`;
    h += `${srcLine(d.source)}</section>`;
  }
  if(c.visaCheck) h += `<section class="card"><h2>ভিসা আসল কিনা ফোনে যাচাই</h2><p style="margin:0">যেকোনো ফোন থেকে <a href="tel:16768" style="font-size:28px;font-weight:900">${bnDigits('16768')}</a> নম্বরে কল করুন (আমি প্রবাসী, সামান্য ফি)।</p></section>`;

  if(D.FEES.length) h += `<section class="card"><h2>সবাইকে যে সরকারি ফি দিতে হয়</h2>${D.FEES.map(f => `<div class="fee"><span>${esc(f.name)}${f.from ? `<br><span class="src">${esc(f.from)}</span>` : ''}</span><b>${taka(f.amount)}</b></div>`).join('')}${D.FEES.map(f => srcLine(f.source)).join('')}</section>`;

  h += `<section class="card"><h2>বৈধভাবে যাওয়ার ধাপ</h2><ol class="steps">${D.STEPS.map(s => `<li><b>${esc(s.title)}</b><span>${esc(s.detail)}</span></li>`).join('')}</ol>
    <div class="btns two"><a class="btn" href="/#c-${esc(c.id)}">টিক দিয়ে ধাপ মনে রাখুন</a><a class="btn ghost" href="/#ledger">টাকার হিসাব রাখুন</a></div></section>`;

  const ups = (D.UPDATES || []).filter(u => u.country === c.id || (u.countries || []).includes(c.id)).sort((x, y) => y.date.localeCompare(x.date));
  if(ups.length) h += `<section class="card"><h2>${esc(c.name)} নিয়ে সর্বশেষ খবর</h2>${ups.slice(0, 3).map(u => `<h3>${esc(u.title)}</h3><div class="src">${bnDate(u.date)}</div><p style="margin:4px 0">${esc(u.what || '')}</p>${u.todo ? `<div class="okbox"><b>আপনার করণীয়:</b> ${esc(u.todo)}</div>` : ''}`).join('')}</section>`;

  if(c.stats && c.stats.length) h += `<section class="card"><h2>${esc(c.name)}-এ বাংলাদেশি: সংখ্যায়</h2><dl class="kv">${c.stats.map(x => `<dt>${esc(x.label)}</dt><dd>${x.text ? esc(x.text) : bnNum(x.n) + (x.unit ? ' ' + esc(x.unit) : ' জন')}</dd>`).join('')}</dl></section>`;

  const faq = [
    [`${c.name} যেতে কত টাকা লাগে?`, c.cap ? `সরকার নির্ধারিত সর্বোচ্চ খরচ ${taka(c.cap.amount)} (${bnDigits(c.cap.year)} সালের হার)।${c.reported ? ` বাস্তবে অনেকে ${lakh(c.reported.min)} থেকে ${lakh(c.reported.max)} টাকা দিচ্ছেন, যার বেশিরভাগ নিয়মবিরুদ্ধ।` : ''} এর বেশি চাইলে লিখিত রসিদ নিন ও অভিযোগ করুন।` : `${c.name} যাওয়ার জন্য সরকার এখনো আলাদা খরচ ঘোষণা করেনি। কেউ "সরকারি রেট" বলে বড় অঙ্ক চাইলে সতর্ক হোন, শুধু BMET লাইসেন্সপ্রাপ্ত এজেন্সির মাধ্যমে লিখিত চুক্তি করে যান।`],
    ['এজেন্সি আসল কিনা কীভাবে বুঝব?', 'এজেন্সির RL নম্বর নিয়ে দালাল নাকি?-র এজেন্সি যাচাই পাতায় বা সরকারি BMET সাইটে দেখুন লাইসেন্স সক্রিয় কিনা। দালাল বা ব্যক্তির হাতে নয়, এজেন্সির নামে রসিদ নিয়ে টাকা দিন।'],
    ['দালাল বেশি টাকা নিলে কোথায় অভিযোগ করব?', 'নিজের জেলার কর্মসংস্থান ও জনশক্তি অফিসে (DEMO) বা ঢাকায় BMET প্রধান কার্যালয়ে লিখিত অভিযোগ করুন। প্রবাসবন্ধু কল সেন্টার ১৬১৩৫ নম্বরেও ফোন করতে পারেন। রসিদ, চুক্তি ও টাকা পাঠানোর প্রমাণ রাখুন।']
  ];
  h += `<section class="card"><h2>সাধারণ প্রশ্ন</h2>${faq.map(([q, a]) => `<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>`;

  h += `<div class="btns two"><a class="btn sun" href="/agency/">এজেন্সির লাইসেন্স যাচাই করুন</a><a class="btn ghost" href="/dalal-chenar-upay/">দালাল চেনার ৮টি লক্ষণ</a></div>`;
  h += shareBox(`${c.name} যাচ্ছেন এমন কাউকে চেনেন? পাঠিয়ে দিন`);

  const same = D.COUNTRIES.filter(x => x.region === c.region && x.id !== c.id);
  h += `<section class="card"><h2>${esc(REGION[c.region] || 'অন্য দেশ')}-এর অন্য দেশ</h2><div class="grid">${same.map(x => `<a href="/desh/${x.id}/">${flagUrl(x) ? `<img src="${flagUrl(x)}" alt="" width="28" loading="lazy">` : ''}<span>${esc(x.name)}${x.cap ? `<small>${taka(x.cap.amount)}</small>` : ''}</span></a>`).join('')}</div><p style="margin:12px 0 0"><a href="/desh/">সব দেশ দেখুন ›</a></p></section>`;

  const share = c.cap ? `${c.name} যেতে সরকারি খরচ মাত্র ${taka(c.cap.amount)}। দালাল এর বেশি চাইলে যাচাই করুন:` : `${c.name} যাওয়ার আগে দালালের ফাঁদ চিনে নিন:`;
  return page({
    url, title: countryTitle(c), desc: countryDesc(c), h, share,
    image: `${SITE}/og/desh-${c.id}.jpg`,
    crumbs: [['সব দেশ', '/desh/'], [c.name, url]],
    ld: [{'@context':'https://schema.org','@type':'FAQPage',mainEntity:faq.map(([q, a]) => ({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))}]
  });
}

function countryIndex(){
  let h = `<section class="hero"><h1>কোন দেশে যেতে কত টাকা লাগে?</h1><p>${bnNum(D.COUNTRIES.length)}টি দেশের সরকারি খরচ, ভিসার অবস্থা আর দালালের ফাঁদ, এক জায়গায়।</p></section>`;
  const capped = D.COUNTRIES.filter(c => c.cap).sort((a, b) => a.cap.amount - b.cap.amount);
  h += `<section class="card"><h2>সরকার নির্ধারিত সর্বোচ্চ খরচ</h2>${capped.map(c => `<div class="fee"><a href="/desh/${c.id}/" style="font-weight:700">${esc(c.name)}</a><b>${taka(c.cap.amount)}</b></div>`).join('')}<div class="src">এর বেশি টাকা নেওয়া নিয়মবিরুদ্ধ। প্রতিটি দেশের পাতায় সূত্র দেওয়া আছে।</div></section>`;
  for(const r of D.REGIONS){
    const list = D.COUNTRIES.filter(c => c.region === r.id); if(!list.length) continue;
    h += `<section class="card"><h2>${esc(r.name)}</h2><div class="grid">${list.map(x => `<a href="/desh/${x.id}/">${flagUrl(x) ? `<img src="${flagUrl(x)}" alt="" width="28" loading="lazy">` : ''}<span>${esc(x.name)}<small>${x.cap ? taka(x.cap.amount) : x.access ? ACCESS[x.access.state][0] : ''}</small></span></a>`).join('')}</div></section>`;
  }
  h += shareBox();
  return page({url: '/desh/', title: `কোন দেশে যেতে কত টাকা লাগে? ${bnDigits(YEAR)} সালের সরকারি খরচের তালিকা | দালাল নাকি?`,
    desc: `সৌদি আরব, মালয়েশিয়া, কাতার, ওমান, দুবাইসহ ${bnNum(D.COUNTRIES.length)}টি দেশে কাজে যেতে সরকার নির্ধারিত খরচ ও ভিসার অবস্থা। দালালকে টাকা দেওয়ার আগে মিলিয়ে নিন।`,
    h, share: 'কোন দেশে যেতে সরকারি খরচ কত, এক পাতায় দেখুন:', crumbs: [['সব দেশ', '/desh/']], image: `${SITE}/og/desh.jpg`});
}

/* ---------- agencies ---------- */
const AG_INFO = {
  active:    ['active', '✓', 'লাইসেন্স সক্রিয়', 'সরকারি তালিকায় এই এজেন্সির লাইসেন্স সক্রিয় আছে। তবুও লিখিত চুক্তি ও প্রতিটি টাকার রসিদ ছাড়া টাকা দেবেন না, আর সরকারি খরচের বেশি দেবেন না।'],
  expired:   ['bad', '✕', 'লাইসেন্সের মেয়াদ শেষ', 'এই এজেন্সির লাইসেন্সের মেয়াদ শেষ। নতুন করে নবায়ন না হওয়া পর্যন্ত এদের টাকা দেবেন না।'],
  cancelled: ['bad', '✕', 'লাইসেন্স বাতিল', 'সরকার এই এজেন্সির লাইসেন্স বাতিল করেছে। এদের টাকা দেবেন না। আগে দিয়ে থাকলে রসিদ ও কাগজ রেখে অভিযোগ করুন।'],
  suspended: ['bad', '✕', 'লাইসেন্স স্থগিত', 'এই এজেন্সির লাইসেন্স স্থগিত। এখন এদের মাধ্যমে কর্মী পাঠানো যায় না। টাকা দেবেন না।'],
  'server locked': ['mid', '!', 'সরকারি সার্ভারে লক করা', 'BMET-এর সিস্টেমে এই এজেন্সির কাজ আটকে রাখা হয়েছে। বিষয়টি পরিষ্কার না হওয়া পর্যন্ত টাকা দেবেন না।']
};
const agStatus = r => (r[2] === 'active' && r[3] && r[3] < TODAY) ? 'expired' : r[2];
const pillCls = st => ({active:'', expired:'expired', cancelled:'cancelled', suspended:'suspended', 'server locked':'locked'})[st] ?? 'unknown';
const letterOf = name => { const ch = (name.trim()[0] || '#').toUpperCase(); return /[A-Z]/.test(ch) ? ch : '0-9'; };
const letterSlug = l => l === '0-9' ? 'num' : l.toLowerCase();

function agencyPage(r){
  const [rl, name, , exp] = r;
  const st = agStatus(r), info = AG_INFO[st] || ['mid', '?', esc(st), 'অবস্থা নিশ্চিত নয়, সরকারি তালিকায় দেখুন।'];
  const n = rl.replace(/^0+/, '') || rl;
  const flagged = (D.AGENCIES_FLAGGED || []).find(a => a.rl.replace(/^0+/, '') === n);
  const url = `/agency/${n}/`;
  let h = `<section class="hero"><h1>${esc(name)}</h1><p>রিক্রুটিং এজেন্সি · লাইসেন্স নম্বর RL-${bnDigits(rl)}</p></section>
  <div class="agstat ${info[0]}"><span class="ic" aria-hidden="true">${info[1]}</span><span>${info[2]}<small>${info[3]}</small></span></div>
  <section class="card"><h2>লাইসেন্সের তথ্য</h2><dl class="kv"><dt>এজেন্সির নাম</dt><dd>${esc(name)}</dd><dt>RL নম্বর</dt><dd>${bnDigits(rl)}</dd><dt>অবস্থা</dt><dd>${info[2]}</dd>${exp ? `<dt>মেয়াদ</dt><dd>${bnDate(exp)}</dd>` : ''}</dl>
  ${flagged ? `<div class="warn"><b>${esc(flagged.date)}:</b> ${esc(flagged.reason)}।${srcLine(flagged.source)}</div>` : ''}
  <div class="src">সরকারি BMET তালিকা থেকে নেওয়া, প্রতিদিন হালনাগাদ হয়। টাকা দেওয়ার আগে সর্বশেষ অবস্থা <a href="https://oep.gov.bd/agencies" target="_blank" rel="noopener">সরকারি সাইটে</a> মিলিয়ে নিন।</div></section>
  <section class="card"><h2>টাকা দেওয়ার আগে ৩টি কাজ</h2><ol class="steps">
    <li><b>এজেন্সির অফিসে গিয়ে কথা বলুন</b><span>দালাল বা মধ্যস্থতাকারীর হাতে নয়, এজেন্সির নামে টাকা দিন।</span></li>
    <li><b>প্রতিটি টাকার রসিদ নিন</b><span>রসিদে এজেন্সির নাম, RL নম্বর, তারিখ ও টাকার অঙ্ক থাকতে হবে।</span></li>
    <li><b>সরকারি খরচের সাথে মেলান</b><span><a href="/desh/">কোন দেশে সরকারি খরচ কত</a> দেখে নিন, বেশি চাইলে লিখিত কারণ চান।</span></li></ol></section>
  <div class="btns two"><a class="btn sun" href="/agency/">অন্য এজেন্সি যাচাই করুন</a><a class="btn ghost" href="/dalal-chenar-upay/">দালাল চেনার লক্ষণ</a></div>
  ${shareBox('এই এজেন্সির কথা কাউকে বলেছে? তাকে পাঠান')}`;
  const verdict = st === 'active' ? 'লাইসেন্স সক্রিয়' : info[2];
  return page({url, title: `${name} (RL-${rl}): ${verdict}। এজেন্সি আসল নাকি? | দালাল নাকি?`,
    desc: `${name} রিক্রুটিং এজেন্সির BMET লাইসেন্স (RL ${rl}) এর অবস্থা: ${verdict}।${exp ? ' মেয়াদ ' + bnDate(exp) + '।' : ''} বিদেশে কাজের জন্য টাকা দেওয়ার আগে যাচাই করুন।`,
    h, share: `${name} (RL-${rl}) এজেন্সির লাইসেন্স: ${verdict}। আপনার এজেন্সি যাচাই করুন:`,
    image: `${SITE}/og/agency-${info[0]}.jpg`,
    crumbs: [['এজেন্সি যাচাই', '/agency/'], [`RL-${rl}`, url]]});
}

function agencyIndex(letters){
  const count = st => A.rows.filter(r => agStatus(r) === st).length;
  let h = `<section class="hero"><h1>রিক্রুটিং এজেন্সি আসল নাকি? লাইসেন্স যাচাই করুন</h1><p>সরকারি BMET তালিকার ${bnNum(A.rows.length)}টি এজেন্সি। নাম বা RL নম্বর লিখে খুঁজুন।</p></section>
  <form class="card calc" id="agform" action="/agency/" role="search">
    <h2><span class="n">RL</span>এজেন্সির নাম বা নম্বর</h2>
    <div class="row"><input id="agq" name="q" placeholder="যেমন ১৪২৮ বা RS International" autocomplete="off"><button class="go" type="submit">খুঁজুন</button></div>
    <ul class="alist" id="agres" style="margin-top:12px;columns:1"></ul>
  </form>
  <section class="card"><h2>তালিকায় কী আছে</h2><dl class="kv"><dt>লাইসেন্স সক্রিয়</dt><dd>${bnNum(count('active'))}টি</dd><dt>মেয়াদ শেষ</dt><dd>${bnNum(count('expired'))}টি</dd><dt>বাতিল</dt><dd>${bnNum(count('cancelled'))}টি</dd><dt>স্থগিত</dt><dd>${bnNum(count('suspended'))}টি</dd></dl><div class="src">প্রতিদিন সরকারি BMET তালিকা থেকে হালনাগাদ করা হয়।</div></section>
  <section class="card"><h2>নামের প্রথম অক্ষর দিয়ে খুঁজুন</h2><div class="az">${letters.map(l => `<a href="/agency/${letterSlug(l)}/">${l}</a>`).join('')}</div></section>
  ${(D.AGENCIES_FLAGGED || []).length ? `<section class="card"><h2>সম্প্রতি খবরে আসা এজেন্সি</h2><ul class="alist" style="columns:1">${D.AGENCIES_FLAGGED.map(a => `<li><a href="/agency/${a.rl.replace(/^0+/, '')}/">${esc(a.name)}</a> <span class="pill cancelled">${a.status === 'suspended' ? 'স্থগিত' : 'বাতিল'}</span><div class="src">${esc(a.reason)}</div></li>`).join('')}</ul></section>` : ''}
  ${shareBox()}
  <script>
  (function(){var f=document.getElementById('agform'),q=document.getElementById('agq'),out=document.getElementById('agres'),L=null;
  var BN='০১২৩৪৫৬৭৮৯',en=function(s){return s.replace(/[০-৯]/g,function(d){return BN.indexOf(d)})};
  var lab={active:'সক্রিয়',expired:'মেয়াদ শেষ',cancelled:'বাতিল',suspended:'স্থগিত','server locked':'লক'},cls={active:'',expired:'expired',cancelled:'cancelled',suspended:'suspended','server locked':'locked'};
  function load(cb){if(L)return cb();var s=document.createElement('script');s.src='/agencies.js';s.onload=function(){L=window.AGENCY_LIST.rows;cb()};document.head.appendChild(s)}
  function go(){var v=en(q.value.trim());if(!v)return;var d=v.replace(/^rl[-\\s]*/i,'').replace(/^0+/,'');
    if(/^\\d+$/.test(d)){location.href='/agency/'+d+'/';return}
    load(function(){var t=v.toLowerCase(),hits=L.filter(function(r){return r[1].toLowerCase().indexOf(t)>=0}).slice(0,30);
    out.innerHTML=hits.length?hits.map(function(r){var n=r[0].replace(/^0+/,'');return '<li><a href=\\"/agency/'+n+'/\\">'+r[1].replace(/[<&]/g,'')+'</a> <span class=\\"pill '+(cls[r[2]]||'')+'\\">'+(lab[r[2]]||r[2])+'</span></li>'}).join(''):'<li>এই নামে কোনো এজেন্সি পাওয়া যায়নি। বানান বদলে দেখুন। তালিকায় না থাকলে ওই এজেন্সিকে টাকা দেবেন না।</li>'})}
  f.addEventListener('submit',function(e){e.preventDefault();go()});
  var m=location.search.match(/[?&]q=([^&]+)/);if(m){q.value=decodeURIComponent(m[1].replace(/\\+/g,' '));go()}})();
  </script>`;
  return page({url: '/agency/', title: 'রিক্রুটিং এজেন্সি লাইসেন্স যাচাই: আসল নাকি ভুয়া? (BMET তালিকা) | দালাল নাকি?',
    desc: `বিদেশে কাজের জন্য রিক্রুটিং এজেন্সির RL নম্বর বা নাম লিখে দেখুন লাইসেন্স সক্রিয়, বাতিল, স্থগিত নাকি মেয়াদ শেষ। ${bnNum(A.rows.length)}টি এজেন্সির সরকারি BMET তালিকা, প্রতিদিন হালনাগাদ।`,
    h, share: 'বিদেশে পাঠানোর এজেন্সি আসল কিনা ১০ সেকেন্ডে যাচাই করুন:', crumbs: [['এজেন্সি যাচাই', '/agency/']], image: `${SITE}/og/agency.jpg`});
}

function agencyLetter(l, rows, letters){
  const url = `/agency/${letterSlug(l)}/`;
  const h = `<section class="hero"><h1>"${l}" দিয়ে শুরু রিক্রুটিং এজেন্সি</h1><p>${bnNum(rows.length)}টি এজেন্সি · সরকারি BMET তালিকা</p></section>
  <section class="card"><div class="az">${letters.map(x => `<a href="/agency/${letterSlug(x)}/"${x === l ? ' style="background:var(--sun);color:#2a1d00"' : ''}>${x}</a>`).join('')}</div></section>
  <section class="card"><ul class="alist">${rows.map(r => { const st = agStatus(r); return `<li><a href="/agency/${r[0].replace(/^0+/, '') || r[0]}/">${esc(r[1])}</a> <span class="pill ${pillCls(st)}">${(AG_INFO[st] || [, , st])[2].replace('লাইসেন্স ', '')}</span></li>`; }).join('')}</ul></section>`;
  return page({url, title: `"${l}" দিয়ে শুরু রিক্রুটিং এজেন্সির লাইসেন্স তালিকা | দালাল নাকি?`,
    desc: `"${l}" অক্ষর দিয়ে শুরু ${bnNum(rows.length)}টি রিক্রুটিং এজেন্সির BMET লাইসেন্সের অবস্থা: সক্রিয়, বাতিল, স্থগিত বা মেয়াদ শেষ।`,
    h, crumbs: [['এজেন্সি যাচাই', '/agency/'], [l, url]], image: `${SITE}/og/agency.jpg`});
}

/* ---------- study countries (Bangla at /porashona/<id>/, English at /porashona/<id>/en/) ---------- */
function studyPage(id, lang = 'bn'){
  const en = lang === 'en', L = (b, e) => en ? e : b, SD = en ? S_EN : S;
  const c = SD.COUNTRIES.find(x => x.id === id);
  const bnUrl = `/porashona/${c.id}/`, enUrl = `${bnUrl}en/`, url = en ? enUrl : bnUrl;
  const home = '/porashona/' + L('', '?lang=en');
  const fl = c.flag ? '/' + c.flag.replace(/^(\.\.\/)+/, '') : '';
  const year = L(bnDigits(YEAR), YEAR);
  let h = `<section class="hero"><h1>${fl ? `<img class="flag" src="${fl}" alt="" width="56">` : ''}${L(`${esc(c.name)}-এ পড়তে যেতে কত টাকা লাগে?`, `How much does it cost to study in ${esc(c.en)}?`)}</h1><p>${L(esc(c.en) + ' · ', '')}${esc(c.visa)} · ${L('যাচাই', 'checked')} ${esc(SD.META.checked)}</p></section>`;
  if(c.money) h += `<section class="answer study"><div class="k">${L('ভিসার জন্য অ্যাকাউন্টে দেখাতে হয়', 'Money to show in your account for the visa')}</div><div class="big">${esc(c.money.big)}</div><div class="s">${esc(c.money.unit)}</div>${c.money.note ? `<div class="times">${esc(c.money.note)}</div>` : ''}</section>`;
  if(c.rows) h += `<section class="card"><h2>${L('মূল নিয়ম', 'Key rules')}</h2><dl class="kv stack">${c.rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd style="font-weight:600">${esc(v)}</dd>`).join('')}</dl></section>`;
  if(c.news && c.news.length) h += `<div class="warn"><b>${L('নতুন পরিবর্তন:', 'Recent changes:')}</b><ul style="margin:4px 0 0;padding-left:20px">${c.news.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>`;
  if(c.docs) h += `<section class="card"><h2>${L('যেসব কাগজ লাগবে', 'Documents you need')}</h2><ol class="steps">${c.docs.map(([k, v]) => `<li><b>${esc(k)}</b><span>${esc(v)}</span></li>`).join('')}</ol></section>`;
  const flags = (SD.FLAGS || []).filter(f => f.hi).slice(0, 4);
  if(flags.length) h += `<section class="card"><h2>${L('কনসালটেন্সি এসব বললে সাবধান', 'Be careful if a consultancy says this')}</h2>${flags.map(f => `<div class="warn"><b>${esc(f.t)}</b><div>${esc(f.d)}</div></div>`).join('')}<p style="margin:8px 0 0"><a href="${home}#flags">${L('সব লক্ষণ দেখুন ›', 'See all the warning signs ›')}</a></p></section>`;
  if(c.official) h += `<a class="btn" href="${esc(c.official)}" target="_blank" rel="noopener" style="width:100%">${L('সরকারি ভিসা পাতা', 'Official visa page')}: ${esc(c.who || c.en)}</a>`;
  if(c.src) h += `<div class="src" style="margin-top:12px">${L('সূত্র', 'Sources')}: ${c.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join(' · ')}</div>`;
  h += shareBox(L(`${c.name}-এ পড়তে চায় এমন কাউকে পাঠান`, `Send this to someone who wants to study in ${c.en}`), en);
  h += `<section class="card"><h2>${L('অন্য দেশে পড়াশোনা', 'Study in another country')}</h2><div class="grid">${SD.COUNTRIES.filter(x => x.id !== c.id).map(x => `<a href="/porashona/${x.id}/${L('', 'en/')}">${x.flag ? `<img src="/${x.flag.replace(/^(\.\.\/)+/, '')}" alt="" width="28" loading="lazy">` : ''}<span>${esc(x.name)}<small>${esc(x.short || '')}</small></span></a>`).join('')}</div></section>`;
  return page({url, lang, alt: en ? bnUrl : enUrl,
    title: L(`${c.name}-এ পড়তে যেতে কত টাকা লাগে? স্টুডেন্ট ভিসা, ব্যাংক ব্যালেন্স ও কাগজ (${year}) | দালাল নাকি?`,
             `Studying in ${c.en}: student visa, bank balance and documents (${year}) | Dalal Naki?`),
    desc: L(`${c.name} (${c.en}) স্টুডেন্ট ভিসা: ${c.money ? c.money.big + ' ' + c.money.unit + '। ' : ''}ভিসা ফি, কাজের নিয়ম, কাগজপত্র আর কনসালটেন্সির ফাঁদ, বাংলায়।`,
            `${c.en} student visa for Bangladeshi students: ${c.money ? c.money.big + ' ' + c.money.unit + '. ' : ''}Visa fee, work rules, documents and consultancy traps.`),
    h, share: L(`${c.name}-এ পড়তে যেতে আসলে কত টাকা লাগে, কনসালটেন্সির কথায় নয়, সরকারি তথ্যে দেখুন:`, `What it really costs to study in ${c.en}, from official information, not a consultancy's word:`),
    image: `${SITE}/og/study-${c.id}.jpg`, study: true, crumbs: [[L('বিদেশে পড়াশোনা', 'Study abroad'), home], [c.name, url]]});
}

/* ---------- guides ---------- */
function dalalPage(){
  let h = `<section class="hero"><h1>দালাল চেনার উপায়: ${bnNum(D.RED_FLAGS.length)}টি লক্ষণ</h1><p>বিদেশে পাঠানোর কথা বলে কেউ এসব বললে টাকা দেওয়ার আগে থামুন।</p></section>`;
  h += D.RED_FLAGS.map((f, i) => `<section class="card"><h2><span class="n">${bnDigits(i + 1)}</span>"${esc(f.claim.replace(/[।.]$/, ''))}"</h2><p style="margin:0"><b>কেন বিপদ:</b> ${esc(f.why)}</p><div class="okbox"><b>আপনার করণীয়:</b> ${esc(f.todo)}</div></section>`).join('');
  h += `<div class="btns two"><a class="btn sun" href="/#check">চাকরির প্রস্তাব মিলিয়ে দেখুন</a><a class="btn ghost" href="/agency/">এজেন্সি যাচাই</a></div>`;
  if(D.MYTHS && D.MYTHS.length) h += `<section class="card"><h2>ভুল ধারণা ও সত্য</h2>${D.MYTHS.map(m => `<details class="faq"><summary>ভুল: ${esc(m.myth)}</summary><p><b>সত্য:</b> ${esc(m.fact)}</p>${m.todo ? `<div class="okbox">${esc(m.todo)}</div>` : ''}</details>`).join('')}</section>`;
  h += `<section class="card"><h2>অভিযোগ ও যাচাইয়ের সরকারি জায়গা</h2>${D.CONTACTS.map(c => `<div class="fee"><span><b>${esc(c.name)}</b><br><span class="src">${esc(c.note || '')}</span></span>${c.phone ? `<a href="tel:${esc(c.phone)}" style="font-weight:900;font-size:20px">${bnDigits(c.phone)}</a>` : c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener">সাইট ›</a>` : ''}</div>`).join('')}</section>`;
  h += shareBox('এই লক্ষণগুলো পরিবারের সবাইকে পাঠান');
  return page({url: '/dalal-chenar-upay/', title: `দালাল চেনার উপায়: বিদেশে পাঠানোর নামে প্রতারণার ${bnNum(D.RED_FLAGS.length)}টি লক্ষণ | দালাল নাকি?`,
    desc: 'রসিদ ছাড়া টাকা, ভিজিট ভিসায় কাজ, ছাড়পত্র লাগবে না: বিদেশে পাঠানোর নামে দালালের চেনা কথাগুলো আর আপনার করণীয়। টাকা দেওয়ার আগে পড়ুন।',
    h, share: 'দালাল এসব কথা বললে টাকা দেবেন না। পরিবারের সবাইকে পাঠান:', crumbs: [['দালাল চেনার উপায়', '/dalal-chenar-upay/']], image: `${SITE}/og/dalal.jpg`});
}
function aboutPage(){
  const h = `<section class="hero"><h1>দালাল নাকি? কী ও কেন</h1></section><section class="card prose">
  <p>প্রতি বছর লাখো বাংলাদেশি কাজ বা পড়াশোনার জন্য বিদেশে যান। অনেক পরিবার জমি বিক্রি করে বা ধার করে দালালকে সরকারি খরচের কয়েক গুণ টাকা দেন, কেউ কেউ সব হারান।</p>
  <p><b>দালাল নাকি?</b> একটি বিনামূল্যের ওয়েবসাইট, যেখানে টাকা দেওয়ার আগে সরকারি খরচ, এজেন্সির লাইসেন্স আর দালালের চেনা কৌশল সহজ বাংলায় মিলিয়ে নেওয়া যায়।</p>
  <p>এটি সরকারি সাইট নয়, কোনো এজেন্সি বা কনসালটেন্সির সঙ্গেও যুক্ত নয়। তথ্য সরকারি প্রজ্ঞাপন, BMET-এর এজেন্সি তালিকা ও সংবাদপত্র থেকে নেওয়া, প্রতিটি তথ্যের পাশে সূত্র দেওয়া থাকে। এজেন্সির তালিকা প্রতিদিন নিজে থেকে হালনাগাদ হয়।</p>
  <p>সাইটটি বানিয়েছেন <a href="https://jahidul68.github.io/" target="_blank" rel="noopener">Md Jahidul Islam</a>।</p>
  <p>কোনো তথ্য ভুল মনে হলে বা নতুন তথ্য দিতে চাইলে <a class="fblink" href="https://www.facebook.com/oye.jahidul.islam/" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#1877f2"/><path fill="#fff" d="M13.4 19.5v-6h2l.3-2.4h-2.3V9.6c0-.7.2-1.2 1.2-1.2h1.2V6.3c-.2 0-1-.1-1.8-.1-1.8 0-3.1 1.1-3.1 3.2v1.8H9v2.4h2v6z"/></svg>Facebook-এ এখানে জানান</a>, অথবা ইমেইল করুন: <span style="user-select:all;overflow-wrap:anywhere">jijahidul68@gmail.com</span>।</p></section>`;
  return page({url: '/about/', title: 'আমাদের কথা | দালাল নাকি?', desc: 'দালাল নাকি? বিদেশে কাজ ও পড়াশোনায় যাওয়ার আগে সরকারি তথ্য যাচাই করার বিনামূল্যের বাংলা ওয়েবসাইট।', h, crumbs: [['আমাদের কথা', '/about/']]});
}
function privacyPage(){
  const h = `<section class="hero"><h1>গোপনীয়তা নীতি</h1><p>সর্বশেষ পরিবর্তন: ${bnDate('2026-12-14')}</p></section><section class="card prose">
  <p><b>আপনার তথ্য আপনার ফোনেই থাকে।</b> টাকার হিসাব, টিক দেওয়া ধাপ, ভাষা ও ডার্ক মোডের পছন্দ শুধু আপনার ব্রাউজারে (localStorage) জমা থাকে, আমাদের কাছে পাঠানো হয় না।</p>
  <p><b>ভিজিটর গণনা:</b> আজ কতজন সাইটে এসেছেন তা দেখাতে একটি গণনা সেবা ব্যবহার করা হয়। এতে আপনার নাম, ফোন নম্বর বা অন্য ব্যক্তিগত তথ্য যায় না।</p>
  <p><b>মানচিত্রে উত্তর:</b> মানচিত্রে আপনি নিজে থেকে জেলা, দেশ বা খরচ জানালে তা নাম ছাড়া জমা হয় এবং সবার জন্য মোট সংখ্যা হিসেবে দেখানো হয়।</p>
  <p><b>ফন্ট:</b> বাংলা লেখা ঠিকভাবে দেখাতে Google Fonts থেকে ফন্ট আনা হয়, তাই Google আপনার IP ঠিকানা দেখতে পারে।</p>
  <p><b>বিজ্ঞাপন:</b> ভবিষ্যতে সাইট চালানোর খরচ মেটাতে বিজ্ঞাপন দেখানো হতে পারে। তখন বিজ্ঞাপনদাতা (যেমন Google AdSense) কুকি ব্যবহার করে আপনার আগ্রহ অনুযায়ী বিজ্ঞাপন দেখাতে পারে, এবং এই পাতা সেই অনুযায়ী হালনাগাদ করা হবে। রিক্রুটিং এজেন্সি বা ভিসা কনসালটেন্সির বিজ্ঞাপন আমরা দেখাব না।</p>
  <p>প্রশ্ন থাকলে <a class="fblink" href="https://www.facebook.com/oye.jahidul.islam/" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#1877f2"/><path fill="#fff" d="M13.4 19.5v-6h2l.3-2.4h-2.3V9.6c0-.7.2-1.2 1.2-1.2h1.2V6.3c-.2 0-1-.1-1.8-.1-1.8 0-3.1 1.1-3.1 3.2v1.8H9v2.4h2v6z"/></svg>Facebook-এ জানান</a>, অথবা ইমেইল করুন: <span style="user-select:all;overflow-wrap:anywhere">jijahidul68@gmail.com</span>।</p></section>`;
  return page({url: '/privacy/', title: 'গোপনীয়তা নীতি | দালাল নাকি?', desc: 'দালাল নাকি? সাইটে আপনার কোন তথ্য কোথায় থাকে।', h, crumbs: [['গোপনীয়তা', '/privacy/']]});
}

/* ---------- build ---------- */
write('desh', countryIndex());
for(const c of D.COUNTRIES) write(`desh/${c.id}`, countryPage(c));

const byLetter = {};
for(const r of A.rows) (byLetter[letterOf(r[1])] = byLetter[letterOf(r[1])] || []).push(r);
const letters = Object.keys(byLetter).sort((a, b) => a === '0-9' ? 1 : b === '0-9' ? -1 : a.localeCompare(b));
write('agency', agencyIndex(letters));
for(const l of letters) write(`agency/${letterSlug(l)}`, agencyLetter(l, byLetter[l].sort((a, b) => a[1].localeCompare(b[1])), letters));
const keep = new Set(letters.map(letterSlug));
const seen = new Set();
for(const r of A.rows){
  const n = r[0].replace(/^0+/, '') || r[0];
  if(seen.has(n)) continue; seen.add(n); keep.add(n);
  write(`agency/${n}`, agencyPage(r));
}
// remove pages of agencies that left the list
for(const d of fs.readdirSync(path.join(ROOT, 'agency'))){
  if(!keep.has(d) && fs.statSync(path.join(ROOT, 'agency', d)).isDirectory()) fs.rmSync(path.join(ROOT, 'agency', d), {recursive: true});
}
for(const c of S.COUNTRIES){ write(`porashona/${c.id}`, studyPage(c.id)); write(`porashona/${c.id}/en`, studyPage(c.id, 'en')); }
write('dalal-chenar-upay', dalalPage());
write('about', aboutPage());
write('privacy', privacyPage());

// sitemap: main pages first; lastmod only where we know a real date (agency pages change rarely, so none)
const lm = {'/': D.META.lastUpdated, '/porashona/': null, '/desh/': D.META.lastUpdated, '/agency/': A.date};
const urls = ['/', '/porashona/', ...OUT.filter(u => u !== '/')];
const sm = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${SITE}${u}</loc>${lm[u] || u.startsWith('/desh/') ? `<lastmod>${lm[u] || D.META.lastUpdated}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sm);
console.log(`Built ${OUT.length} pages (${D.COUNTRIES.length} countries, ${seen.size} agencies, ${S.COUNTRIES.length} study) and sitemap.xml with ${urls.length} addresses.`);
