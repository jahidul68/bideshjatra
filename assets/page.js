/* Small script for the static pages: dark-mode button, share buttons and the
   "how much extra is the broker asking?" calculator, which can turn its answer into a picture to share. */
(function(){
var root = document.documentElement;
var EN = root.lang === 'en';
var BN = '০১২৩৪৫৬৭৮৯';
var bnDigits = function(s){ return String(s).replace(/\d/g, function(d){ return BN[d]; }); };
var bnNum = function(n){
  n = Math.round(+n); var i = String(Math.abs(n));
  var g = i.length > 3 ? i.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',') + ',' + i.slice(-3) : i;
  return (n < 0 ? '-' : '') + bnDigits(g);
};
var lakh = function(n){ return n >= 100000 ? bnDigits(String(+(n / 100000).toFixed(2))) + ' লাখ' : bnNum(n); };
var readNum = function(v){
  v = String(v || '').replace(/[০-৯]/g, function(d){ return BN.indexOf(d); }).replace(/[,\s৳]/g, '');
  var m = v.match(/^(\d+(?:\.\d+)?)(লাখ|লক্ষ|lakh|lac|l|হাজার|k)?/i); if(!m) return NaN;
  var n = parseFloat(m[1]), u = (m[2] || '').toLowerCase();
  if(/লাখ|লক্ষ|lakh|lac|^l$/.test(u)) n *= 100000; else if(/হাজার|k/.test(u)) n *= 1000;
  else if(n < 100) n *= 100000; // "4.5" almost always means 4.5 lakh
  return n;
};

/* dark mode */
var tb = document.getElementById('themeb');
if(tb){
  var mq = window.matchMedia('(prefers-color-scheme: dark)');
  var isDark = function(){ return root.dataset.theme ? root.dataset.theme === 'dark' : mq.matches; };
  var MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/></svg>';
  var SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var paint = function(){ tb.innerHTML = isDark() ? SUN : MOON; tb.setAttribute('aria-label', isDark() ? (EN ? 'Light mode' : 'লাইট মোড') : (EN ? 'Dark mode' : 'ডার্ক মোড')); };
  tb.onclick = function(){ root.dataset.theme = isDark() ? 'light' : 'dark'; try{ localStorage.setItem('theme', JSON.stringify(root.dataset.theme)); }catch(e){} paint(); };
  paint();
}

/* language link (study pages): remember the choice, like the EN button on the main site */
document.addEventListener('click', function(e){
  var a = e.target.closest && e.target.closest('.langb[data-lang]'); if(!a) return;
  try{ localStorage.setItem('lang', JSON.stringify(a.dataset.lang)); }catch(err){}
});

/* share buttons: data-share="wa|fb|copy|more" */
var pageUrl = (document.querySelector('link[rel=canonical]') || location).href;
var shareText = function(){ var m = document.querySelector('meta[name=share-text]'); return m ? m.content : document.title; };
function share(how, text, url){
  url = url || pageUrl; text = text || shareText();
  if(how === 'wa') location.href = 'https://wa.me/?text=' + encodeURIComponent(text + '\n' + url);
  else if(how === 'fb') window.open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url), '_blank', 'noopener');
  else if(how === 'more' && navigator.share) navigator.share({title: document.title, text: text, url: url}).catch(function(){});
  else { try{ navigator.clipboard.writeText(text + '\n' + url); flash(EN ? 'Link copied' : 'লিংক কপি হয়েছে'); }catch(e){ prompt(EN ? 'Link' : 'লিংক', url); } }
}
function flash(msg){
  var t = document.getElementById('flash');
  if(!t){ t = document.createElement('div'); t.id = 'flash'; t.setAttribute('role', 'status');
    t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#14201b;color:#fff;padding:10px 18px;border-radius:99px;font-weight:700;z-index:20';
    document.body.appendChild(t); }
  t.textContent = msg; t.hidden = false; clearTimeout(t._h); t._h = setTimeout(function(){ t.hidden = true; }, 2200);
}
document.addEventListener('click', function(e){
  var b = e.target.closest && e.target.closest('[data-share]'); if(!b) return;
  e.preventDefault(); share(b.dataset.share);
});
if(!navigator.share) document.querySelectorAll('[data-share=more]').forEach(function(b){ b.dataset.share = 'copy'; b.textContent = EN ? 'Copy link' : 'লিংক কপি'; });

/* calculator */
var calc = document.getElementById('calc'); if(!calc) return;
var cap = +calc.dataset.cap, name = calc.dataset.name, flag = calc.dataset.flag;
var inp = calc.querySelector('input'), out = document.getElementById('verdict');
var last = null;
function run(n){
  if(!isFinite(n) || n <= 0){ out.hidden = false; out.className = 'verdict'; out.innerHTML = '<p>টাকার অঙ্ক লিখুন, যেমন <b>৪৫০০০০</b> বা <b>৪.৫ লাখ</b>।</p>'; return; }
  var extra = n - cap, times = n / cap; last = {n: n, extra: extra, times: times};
  out.hidden = false;
  if(extra <= cap * 0.02){
    out.className = 'verdict fair';
    out.innerHTML = '<div class="vbig">সরকারি খরচের মধ্যে ✓</div><p>' + taka(n) + ' সরকার নির্ধারিত সর্বোচ্চ ' + taka(cap) + '-এর মধ্যে। তবুও এজেন্সির লাইসেন্স যাচাই করুন আর প্রতিটি টাকার রসিদ নিন।</p>';
  } else {
    out.className = 'verdict';
    out.innerHTML = '<div class="vbig">' + taka(extra) + ' বেশি!</div><p>সরকারি খরচের <b>' + bnDigits((Math.round(times * 10) / 10).toFixed(1)) + ' গুণ</b> চাওয়া হচ্ছে। সরকার নির্ধারিত সর্বোচ্চ খরচ ' + taka(cap) + '। বাড়তি টাকা নেওয়া নিয়মবিরুদ্ধ।</p>' +
      '<div class="btns two"><button class="btn" type="button" id="mkcard">ছবি বানিয়ে শেয়ার করুন</button><a class="btn ghost" href="/#flags">কোথায় অভিযোগ করবেন</a></div>';
    document.getElementById('mkcard').onclick = card;
  }
  out.scrollIntoView({behavior: 'smooth', block: 'nearest'});
}
var taka = function(n){ return '৳' + bnNum(n); };
calc.addEventListener('submit', function(e){ e.preventDefault(); run(readNum(inp.value)); });
var askQ = location.search.match(/[?&]ask=([^&]+)/);
if(askQ){ inp.value = decodeURIComponent(askQ[1].replace(/\+/g, ' ')); setTimeout(function(){ run(readNum(inp.value)); }, 50); }
calc.querySelectorAll('[data-q]').forEach(function(b){ b.onclick = function(){ inp.value = bnDigits(b.dataset.q); run(+b.dataset.q); }; });

function wrap(x, text, w){ var words = text.split(' '), lines = [], l = ''; words.forEach(function(wd){ var t = l ? l + ' ' + wd : wd; if(x.measureText(t).width > w && l){ lines.push(l); l = wd; } else l = t; }); if(l) lines.push(l); return lines; }
async function card(){
  if(!last) return;
  var F = '"Noto Sans Bengali",sans-serif';
  try{ await Promise.all(['900 120px', '800 56px', '600 40px'].map(function(f){ return document.fonts.load(f + ' ' + F, 'বাংলা'); })); }catch(e){}
  var W = 1080, H = 1080, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  var x = cv.getContext('2d'); x.textBaseline = 'top';
  var fit = function(t, px, w){ do{ x.font = '900 ' + px + 'px ' + F; px -= 4; }while(x.measureText(t).width > w && px > 40); };
  x.fillStyle = '#006a4e'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#d7263d'; x.beginPath(); x.arc(W - 90, 110, 210, 0, 7); x.fill();
  x.fillStyle = '#fff'; x.font = '900 64px ' + F; x.fillText('দালাল নাকি?', 72, 64);
  x.font = '700 40px ' + F; x.fillStyle = '#ffe9a8';
  fit(name + ' যেতে আমার কাছে চাওয়া হচ্ছে', 40, W - 144); x.font = x.font.replace('900', '700'); x.fillText(name + ' যেতে আমার কাছে চাওয়া হচ্ছে', 72, 210);
  x.fillStyle = '#fff'; fit(taka(last.n), 120, W - 144); x.fillText(taka(last.n), 72, 270);
  // yellow box
  x.fillStyle = '#ffc21a'; x.beginPath(); x.roundRect(48, 450, W - 96, 330, 36); x.fill();
  x.fillStyle = '#2a1d00'; x.font = '700 40px ' + F; x.fillText('সরকার নির্ধারিত সর্বোচ্চ খরচ ' + taka(cap), 92, 490);
  x.fillStyle = '#b3001b'; fit(taka(last.extra) + ' বেশি!', 112, W - 184); x.fillText(taka(last.extra) + ' বেশি!', 92, 560);
  x.fillStyle = '#2a1d00'; x.font = '800 44px ' + F; x.fillText('সরকারি খরচের ' + bnDigits((Math.round(last.times * 10) / 10).toFixed(1)) + ' গুণ', 92, 700);
  x.fillStyle = '#fff'; x.font = '700 40px ' + F;
  wrap(x, 'আপনার কাছে কত চাইছে? দালালকে টাকা দেওয়ার আগে যাচাই করুন:', W - 144).forEach(function(l, i){ x.fillText(l, 72, 820 + i * 56); });
  x.fillStyle = '#ffc21a'; x.font = '900 56px ' + F; x.fillText('dalalnaki.com', 72, 950);
  var blob = await new Promise(function(r){ cv.toBlob(r, 'image/png'); });
  var file = new File([blob], 'dalalnaki-' + (calc.dataset.id || 'cost') + '.png', {type: 'image/png'});
  var text = name + ' যেতে আমার কাছে ' + taka(last.n) + ' চাওয়া হচ্ছে, সরকারি খরচ ' + taka(cap) + '। আপনার কাছে কত চাইছে? যাচাই করুন:';
  if(navigator.canShare && navigator.canShare({files: [file]})){
    try{ await navigator.share({files: [file], text: text + ' ' + pageUrl}); return; }catch(e){ if(e && e.name === 'AbortError') return; }
  }
  var url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
  flash('ছবি ডাউনলোড হয়েছে, এখন WhatsApp বা Facebook-এ দিন');
}
})();
