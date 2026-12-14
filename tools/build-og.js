// Draws the 1200x630 link-preview pictures in /og (what Facebook, WhatsApp and Messenger show when a link is shared).
// Needs Playwright with Chromium:  npm i -D playwright && npx playwright install chromium
// Run after build-pages.js:        node tools/build-og.js          (only redraws pictures whose text changed)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
global.window = {};
require(path.join(ROOT, 'data.js'));
require(path.join(ROOT, 'porashona/data-study.js'));
const D = window.APP_DATA, S = window.STUDY_DATA;
const OUT = path.join(ROOT, 'og');
fs.mkdirSync(OUT, { recursive: true });

const BN = '০১২৩৪৫৬৭৮৯';
const bnDigits = s => String(s).replace(/\d/g, d => BN[d]);
const bnNum = n => { const i = String(Math.round(n)); const g = i.length > 3 ? i.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',') + ',' + i.slice(-3) : i; return bnDigits(g); };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FLAG_CODE = { saudi:'sa',malaysia:'my',qatar:'qa',oman:'om',uae:'ae',kuwait:'kw',singapore:'sg',bahrain:'bh',jordan:'jo',maldives:'mv',lebanon:'lb',brunei:'bn',iraq:'iq',japan:'jp',russia:'ru',korea:'kr',italy:'it',romania:'ro',libya:'ly',serbia:'rs',bosnia:'ba',kosovo:'xk',moldova:'md',belarus:'by',ukraine:'ua',vietnam:'vn',laos:'la',cambodia:'kh',hongkong:'hk',mongolia:'mn',kyrgyzstan:'kg',thailand:'th',greece:'gr',portugal:'pt',croatia:'hr',hungary:'hu',northmacedonia:'mk',poland:'pl',malta:'mt',cyprus:'cy',albania:'al',uk:'gb',spain:'es',mauritius:'mu',seychelles:'sc',southafrica:'za',usa:'us',canada:'ca',brazil:'br',fiji:'fj',australia:'au' };
const flagData = rel => {
  if(!rel) return '';
  const f = path.join(ROOT, rel); if(!fs.existsSync(f)) return '';
  return `data:image/${f.endsWith('.svg') ? 'svg+xml' : 'png'};base64,` + fs.readFileSync(f).toString('base64');
};
const workFlag = id => { const c = FLAG_CODE[id]; if(!c) return ''; return flagData(['png', 'svg'].map(x => `flags/${c}.${x}`).find(f => fs.existsSync(path.join(ROOT, f)))); };

function html({ bg = '#006a4e', bg2 = '#00a37a', kicker, title, boxLabel, boxBig, foot, flag }){
  return `<!doctype html><html lang="bn"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@600;800;900&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;font-family:'Noto Sans Bengali',sans-serif;background:linear-gradient(135deg,${bg},${bg2});color:#fff;position:relative;padding:54px 64px}
.sun{position:absolute;right:-110px;top:-130px;width:420px;height:420px;border-radius:50%;background:#ffc21a}
.dot{position:absolute;left:-70px;bottom:-110px;width:240px;height:240px;border-radius:50%;background:#d7263d;opacity:.9}
.brand{position:relative;font-size:40px;font-weight:900;display:flex;align-items:center;gap:6px}
.brand i{font-style:normal;display:inline-grid;place-items:center;width:50px;height:50px;border-radius:50%;background:#ffc21a;color:#2a1d00;font-size:34px}
.k{position:relative;margin-top:30px;font-size:32px;font-weight:800;color:#ffe9a8}
h1{position:relative;font-size:64px;line-height:1.18;font-weight:900;max-width:${flag ? 820 : 1000}px;margin-top:4px}
.box{position:absolute;left:64px;bottom:56px;background:#ffc21a;color:#2a1d00;border-radius:28px;padding:18px 30px;display:flex;align-items:baseline;gap:18px}
.box span{font-size:28px;font-weight:800}
.box b{font-size:60px;font-weight:900;line-height:1.1}
.foot{position:absolute;right:64px;bottom:66px;font-size:30px;font-weight:800}
.flag{position:absolute;right:70px;top:150px;width:250px;border-radius:16px;box-shadow:0 14px 30px rgba(0,0,0,.35)}
</style></head><body><div class="sun"></div><div class="dot"></div>
<div class="brand">দালাল নাকি<i>?</i></div>
${kicker ? `<div class="k">${esc(kicker)}</div>` : ''}
<h1>${esc(title)}</h1>
${flag ? `<img class="flag" src="${flag}" alt="">` : ''}
${boxBig ? `<div class="box">${boxLabel ? `<span>${esc(boxLabel)}</span>` : ''}<b>${esc(boxBig)}</b></div>` : ''}
${foot ? `<div class="foot">${esc(foot)}</div>` : ''}
</body></html>`;
}

const jobs = [];
const add = (name, o) => jobs.push({ name, page: html(o) });
add('site', { kicker: 'বিদেশে যাওয়ার আগে', title: 'দালালকে টাকা দেওয়ার আগে ৫ মিনিটে যাচাই করুন', boxLabel: 'সরকারি খরচ · এজেন্সি · দালালের লক্ষণ', boxBig: 'বিনামূল্যে', foot: 'dalalnaki.com' });
add('desh', { kicker: `${bnDigits(D.COUNTRIES.length)}টি দেশ`, title: 'কোন দেশে যেতে সরকারি খরচ কত?', boxLabel: 'যেমন সৌদি আরব', boxBig: '৳' + bnNum((D.COUNTRIES.find(c => c.id === 'saudi') || {cap: {amount: 165000}}).cap.amount), foot: 'dalalnaki.com' });
add('agency', { kicker: 'রিক্রুটিং এজেন্সি', title: 'লাইসেন্স আসল নাকি বাতিল? ১০ সেকেন্ডে যাচাই', boxLabel: 'সরকারি BMET তালিকা', boxBig: 'প্রতিদিন হালনাগাদ', foot: 'dalalnaki.com' });
add('agency-active', { kicker: 'রিক্রুটিং এজেন্সি যাচাই', title: 'এই এজেন্সির লাইসেন্স সক্রিয়', boxLabel: 'তবুও', boxBig: 'রসিদ ছাড়া টাকা নয়', foot: 'dalalnaki.com' });
add('agency-bad', { bg: '#a3122a', bg2: '#d7263d', kicker: 'রিক্রুটিং এজেন্সি যাচাই', title: 'সাবধান! এই এজেন্সির লাইসেন্স বৈধ নয়', boxBig: 'টাকা দেবেন না', foot: 'dalalnaki.com' });
add('agency-mid', { bg: '#8a5200', bg2: '#c27700', kicker: 'রিক্রুটিং এজেন্সি যাচাই', title: 'এই এজেন্সির অবস্থা পরিষ্কার নয়', boxBig: 'আগে যাচাই করুন', foot: 'dalalnaki.com' });
add('dalal', { bg: '#a3122a', bg2: '#d7263d', kicker: 'বিদেশে পাঠানোর নামে প্রতারণা', title: `দালাল চেনার ${bnDigits(D.RED_FLAGS.length)}টি লক্ষণ`, boxLabel: 'টাকা দেওয়ার আগে', boxBig: 'মিলিয়ে নিন', foot: 'dalalnaki.com' });
add('study', { bg: '#3a4fd8', bg2: '#6a3fd8', kicker: 'বিদেশে পড়াশোনা', title: 'কনসালটেন্সিকে টাকা দেওয়ার আগে যাচাই করুন', boxLabel: `${bnDigits(S.COUNTRIES.length)}টি দেশের`, boxBig: 'ভিসার টাকা ও কাগজ', foot: 'dalalnaki.com' });
for(const c of D.COUNTRIES){
  add('desh-' + c.id, c.cap
    ? { kicker: 'কাজের ভিসা', title: `${c.name} যেতে কত টাকা লাগে?`, boxLabel: 'সরকারি সর্বোচ্চ খরচ', boxBig: '৳' + bnNum(c.cap.amount), flag: workFlag(c.id) }
    : { kicker: 'কাজের ভিসা', title: `${c.name} যেতে কত টাকা লাগে?`, boxLabel: 'দালালের কথায় নয়,', boxBig: 'যাচাই করুন', flag: workFlag(c.id) });
}
for(const c of S.COUNTRIES){
  add('study-' + c.id, { bg: '#3a4fd8', bg2: '#6a3fd8', kicker: 'স্টুডেন্ট ভিসা', title: `${c.name}-এ পড়তে কত টাকা দেখাতে হয়?`, boxLabel: 'ভিসার জন্য', boxBig: c.money ? c.money.big : 'যাচাই করুন', flag: flagData((c.flag || '').replace(/^(\.\.\/)+/, '')) });
}

(async () => {
  const hashFile = path.join(OUT, '.hashes.json');
  const old = fs.existsSync(hashFile) ? JSON.parse(fs.readFileSync(hashFile, 'utf8')) : {};
  const now = {};
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  let drawn = 0;
  for(const j of jobs){
    const h = crypto.createHash('sha1').update(j.page).digest('hex').slice(0, 12);
    now[j.name] = h;
    const file = path.join(OUT, j.name + '.jpg');
    if(old[j.name] === h && fs.existsSync(file)) continue;
    await page.setContent(j.page, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: file, type: 'jpeg', quality: 80 });
    drawn++;
  }
  await browser.close();
  fs.writeFileSync(hashFile, JSON.stringify(now, null, 0) + '\n');
  console.log(`Link pictures: ${drawn} drawn, ${jobs.length - drawn} unchanged.`);
})();
