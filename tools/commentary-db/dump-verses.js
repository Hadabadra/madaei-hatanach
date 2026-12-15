// #973 — אוסף לכל פסוק את ערכי עינים למקרא שמוצמדים אליו (verses[].ref בכל המדריכים) → /tmp/verse-index.json
//   node tools/commentary-db/dump-verses.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const core = fs.readFileSync('shell/core.js', 'utf8');
const G = [...core.matchAll(/\{ id: '([^']+)', label: '([^']+)', icon: '([^']*)', loaderPath: '([^']+)'/g)].map(m => ({ id: m[1], label: m[2], icon: m[3], loader: m[4] }));
const out = []; let n = 0;
for (const g of G){
  if (!fs.existsSync(g.loader)) continue;
  const dir = path.dirname(g.loader), ctx = {}; vm.createContext(ctx);
  for (const m of fs.readFileSync(g.loader, 'utf8').matchAll(/<script src="([^"]+)"/g)){
    if (/images/.test(m[1])) continue;
    try { vm.runInContext(fs.readFileSync(path.join(dir, m[1]), 'utf8').replace(/\b(const|let)\b/g, 'var'), ctx, { timeout: 30000 }); } catch(e){ console.error(g.id, m[1], e.message); }
  }
  for (const e of ctx.DATA || []){
    const short = String(e.role || e.note || ((e.methods || [])[0] || {}).explanation || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
    for (const v of e.verses || []) if (v && v.ref){ out.push([g.id, g.label, g.icon, e.name, short.length > 140 ? short.slice(0, 140).replace(/\s\S*$/, '') + '…' : short, v.ref]); n++; }
  }
}
fs.writeFileSync('/tmp/verse-index.json', JSON.stringify(out));
console.log('guides', G.length, 'refs', n);
