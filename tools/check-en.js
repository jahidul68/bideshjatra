// Lists every Bangla text that has no English yet:
//   data.js                 -> data-en.js
//   porashona/data-study.js -> porashona/data-study-en.js
// Run from the repo folder:  node tools/check-en.js
// Paste the output into the named file and replace each "TODO" with the English.
global.window = {};
require('../data.js');
require('../data-en.js');
require('../porashona/data-study.js');
require('../porashona/data-study-en.js');
function missing(data, en, skip){
  const out = new Set();
  (function walk(v, path){
    if(Array.isArray(v)) v.forEach((x, i) => walk(x, path + '[' + i + ']'));
    else if(v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, path + '.' + k));
    else if(typeof v === 'string' && /[ঀ-৿]/.test(v) && !/^[০-৯\s.,:\-–/%]+$/.test(v)
            && !(skip && path.startsWith(skip)) && !(v in en)) out.add(v);
  })(data, '');
  return out;
}
let bad = 0;
for(const [name, data, en, file, skip] of [
  ['data.js', window.APP_DATA, window.APP_DATA_EN, 'data-en.js', '.NEWS_SEARCH_URL'],
  ['porashona/data-study.js', window.STUDY_DATA, window.STUDY_DATA_EN, 'porashona/data-study-en.js']
]){
  const m = missing(data, en, skip);
  if(!m.size){ console.log(`All Bangla text in ${name} has English. 👍`); continue; }
  bad = 1;
  console.log(`${m.size} text(s) in ${name} need English. Add these lines to ${file}:\n`);
  for(const v of m) console.log('  ' + JSON.stringify(v) + ': "TODO",');
  console.log('');
}
process.exit(bad);
