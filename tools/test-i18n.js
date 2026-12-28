const fs = require('fs');
const path = require('path');
let JSDOM, VirtualConsole;
try { ({ JSDOM, VirtualConsole } = require('jsdom')); }
catch (e) { console.log('SKIP: jsdom is not installed'); process.exit(0); }

const REPO = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');
const en = fs.readFileSync(path.join(REPO, 'shell', 'i18n-en.js'), 'utf8');
const i18n = fs.readFileSync(path.join(REPO, 'shell', 'i18n.js'), 'utf8');

let fails = 0;
const ok = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) fails++; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function boot({ locale, stored, navigatorLang }) {
  const vc = new VirtualConsole();
  const dom = new JSDOM(html, { url: 'http://localhost/plugin/', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: vc });
  const w = dom.window;
  if (stored) {
    try { w.localStorage.setItem('madaei_hatanach_ui_prefs_v1', JSON.stringify({ uiLang: stored })); } catch (e) {}
  }
  if (locale) {
    w.Otzaria = { _ev: {}, on(name, cb) { (this._ev[name]=this._ev[name]||[]).push(cb); }, call: async () => ({ data: { locale } }) };
  }
  Object.defineProperty(w.navigator, 'language', { value: navigatorLang || 'en-US', configurable: true });
  w.eval(en); w.eval(i18n);
  return w;
}

(async () => {
  let w = boot({ locale: 'en-US', navigatorLang: 'he-IL' });
  await wait(120);
  // madaei applies via plugin.boot event or auto; try manual setLanguage
  let r = w.setLanguage('en');
  ok(r === true, 'setLanguage(en) returns true');
  ok(w.document.documentElement.getAttribute('lang') === 'en', 'lang=en after setLanguage(en)');

  w = boot({ stored: 'en', navigatorLang: 'he-IL' });
  await wait(120);
  // stored choice path: uiLangOverride returns 'en', DOMContentLoaded calls setLanguage
  ok(w.document.documentElement.getAttribute('lang') === 'en', 'stored en -> English');

  w = boot({ stored: 'he' });
  await wait(80);
  let ret = w.setLanguage('he');
  ok(ret === false, 'setLanguage(he) returns false (no English dict)');

  console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})();