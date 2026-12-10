# -*- coding: utf-8 -*-
"""רישום מדריך ייעודי בקוד (אידמפוטנטי). הרצה:
  python3 tools/tractate-guides/register.py <id> <label> <emoji> <masechet|tanakh:ספר> [<issue>] [פרק]
מוסיף: CATEGORIES (shell/core.js), GUIDE_FIELDS (shell/entry-detail.js), וכן
מסכת → MASECHET_TOOLS (shell/talmud.js) + OB_TRACTATE_GUIDES (shell/open-books.js);
ספר תנ״ך → TANAKH_GUIDES (shell/tanakh-book.js)."""
import os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
gid, label, emoji, where = sys.argv[1:5]
issue = sys.argv[5] if len(sys.argv) > 5 else ''
unit = (", unitKind: '%s'" % sys.argv[6]) if len(sys.argv) > 6 else ''   # 'פרק' למדריך בלי בבלי

def edit(path, anchor, line, before=False):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf8').read()
    if line.strip() in s:
        return print('  = ' + path)
    i = s.find(anchor)
    if i < 0: raise SystemExit('עוגן לא נמצא ב-' + path + ': ' + anchor)
    if before:
        s = s[:i] + line + '\n' + s[i:]
    else:
        j = s.find('\n', i) + 1
        s = s[:j] + line + '\n' + s[j:]
    open(p, 'w', encoding='utf8').write(s)
    print('  + ' + path)

edit('shell/core.js', "  { id: 'archaeology'",
     "  { id: '%s', label: '%s', icon: '%s', loaderPath: 'guides/%s/data/_loader.html', noIdentify: true%s },   // %s מדריך ייעודי"
     % (gid, label, emoji, gid, unit, issue), before=True)
edit('shell/entry-detail.js', "  arachin: ['daf','explanation','note'],", "  '%s': ['daf','explanation','note'],   // %s" % (gid, issue))
if where.startswith('tanakh:'):
    book = where[7:]
    edit('shell/tanakh-book.js', 'const TANAKH_GUIDES = {', "  '%s': { guideId: '%s', label: '%s' },   // %s" % (book, gid, label, issue))
else:
    edit('shell/talmud.js', 'const MASECHET_TOOLS = {', "  '%s': { title: '%s', guideId: '%s' },   // %s מדריך ייעודי" % (where, label, gid, issue))
    p = os.path.join(ROOT, 'shell/open-books.js')
    s = open(p, encoding='utf8').read()
    if "'%s': '%s'" % (gid, where) not in s and "%s: '%s'" % (gid, where) not in s:
        s = s.replace("const OB_TRACTATE_GUIDES = { ", "const OB_TRACTATE_GUIDES = { '%s': '%s', " % (gid, where), 1)
        open(p, 'w', encoding='utf8').write(s); print('  + shell/open-books.js')
print('✓ רשום: ' + gid)
