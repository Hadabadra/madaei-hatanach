#!/usr/bin/env node
// 7.21.0 (#1135) — הסגנון של לשון הקודש לתוך עינים למקרא: אותו css/style.css, כשהוא חי ב-Shadow DOM (js/host.js של KLI-MULON).
// מה משתנה: ערכי הצבע והגופן מוסרים (הם באים מעינים למקרא, כולל מצב כהה), ו-html/body/:root הופכים למעטפת שבתוך ה-shadow.
// שימוש: node tools/kli-css.js <kli/css/style.css> <out.css>
const fs = require('fs');
const [, , src, out] = process.argv;
let s = fs.readFileSync(src, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const before = s.length;
s = s.replace(/@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*:root\s*\{[^}]*\}\s*\}/g, '');
s = s.replace(/:root\s*\{([^}]*)\}/g, (_, b) => {
  const keep = b.split(';').map(x => x.trim()).filter(x => x && !/^--(color|font|radius)-/.test(x));
  return keep.length ? '.kli-html{' + keep.join(';') + '}' : '';
});
s = s.replace(/([^{}]+)\{/g, (m, sel) => sel.trim().startsWith('@') ? m
  : sel.replace(/:root\b/g, '.kli-html').replace(/(^|[\s,>+~(])(html|body)(?=[\s,.:#[>+~)]|$)/g, '$1.kli-$2') + '{');
if (/(^|[\s,}])(html|body)[\s.,{]/.test(s) || /:root/.test(s)) { console.error('נשאר סלקטור של העמוד'); process.exit(1); }
if (/#[0-9a-f]{3,8}\b(?=[^{}]*\})|rgba?\(/i.test(s.replace(/url\([^)]*\)/g, ''))) { console.error('נשאר צבע קבוע'); process.exit(1); }
fs.writeFileSync(out, s);
console.log('kli-css: ' + before + ' → ' + s.length);
