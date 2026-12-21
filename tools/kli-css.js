#!/usr/bin/env node
// 7.21.0 (#1135) — הסגנון של לשון הקודש לתוך עינים למקרא: אותו css/style.css, כשהוא חי ב-Shadow DOM (js/host.js של KLI-MULON).
// מה משתנה: ערכי הצבע והגופן מוסרים (הם באים מעינים למקרא, כולל מצב כהה), ו-html/body/:root הופכים למעטפת שבתוך ה-shadow.
// הערכים המקוריים נשמרים בקובץ שני (orig.css): משתני --klio-* ב-:root של המסמך, לבחירת ״העיצוב המקורי״ בהגדרות.
// שימוש: node tools/kli-css.js <kli/css/style.css> <out.css> <orig.css>
const fs = require('fs');
const [, , src, out, orig] = process.argv;
let s = fs.readFileSync(src, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const before = s.length;
const vars = re => { const o = {}; (s.match(re) || []).forEach(b => b.replace(/--((?:color|font|radius)-[a-z-]+)\s*:\s*([^;}]+)/g, (_, k, v) => { o[k] = v.trim(); })); return o; };
const darkRe = /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*:root\s*\{[^}]*\}\s*\}/g, dark = vars(darkRe), light = (() => { const all = s; s = s.replace(darkRe, ''); const v = vars(/:root\s*\{[^}]*\}/g); s = all; return v; })();
if (!light['color-primary'] || !dark['color-primary']) { console.error('לא נמצאה ערכת הצבעים המקורית'); process.exit(1); }
const decl = (o, p) => Object.keys(o).map(k => '--klio' + p + k + ':' + o[k]).join(';'), use = (o, p) => Object.keys(o).map(k => '--' + k + ':var(--klio' + p + k + ')').join(';');
s = s.replace(/@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*:root\s*\{[^}]*\}\s*\}/g, '');
s = s.replace(/:root\s*\{([^}]*)\}/g, (_, b) => {
  const keep = b.split(';').map(x => x.trim()).filter(x => x && !/^--(color|font|radius)-/.test(x));
  return keep.length ? '.kli-html{' + keep.join(';') + '}' : '';
});
s = s.replace(/([^{}]+)\{/g, (m, sel) => sel.trim().startsWith('@') ? m
  : sel.replace(/:root\b/g, '.kli-html').replace(/(^|[\s,>+~(])(html|body)(?=[\s,.:#[>+~)]|$)/g, '$1.kli-$2') + '{');
if (/(^|[\s,}])(html|body)[\s.,{]/.test(s) || /:root/.test(s)) { console.error('נשאר סלקטור של העמוד'); process.exit(1); }
if (/#[0-9a-f]{3,8}\b(?=[^{}]*\})|rgba?\(/i.test(s.replace(/url\([^)]*\)/g, ''))) { console.error('נשאר צבע קבוע'); process.exit(1); }
s += '.kli-html.kli-orig{' + use(light, '-') + '}.kli-html.kli-orig.kli-dark{' + use(dark, 'd-') + '}';
fs.writeFileSync(out, s);
fs.writeFileSync(orig, ':root{' + decl(light, '-') + ';' + decl(dark, 'd-') + '}');
console.log('kli-css: ' + before + ' → ' + s.length);
