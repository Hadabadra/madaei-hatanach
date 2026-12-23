#!/usr/bin/env bash
# 7.11.0 (#1081): לשון הקודש נטען בתוך עינים למקרא (kli/, ר׳ shell/study-reader.js).
# לא שומרים את הקבצים בגיט — בכל אריזה מורידים את החבילה העדכנית מ-Hadabadra/KLI-MULON ומחלצים.
# שימוש: tools/fetch-kli.sh [package.otzplugin]   (בלי ארגומנט — הגרסה האחרונה ב-Releases)
set -euo pipefail
cd "$(dirname "$0")/.."
# 7.26.1: כשלשון הקודש מושהה (shell/core.js) — הנתונים שלו אינם נארזים כלל
if grep -q "^window.MHKliPaused = true" shell/core.js; then rm -rf kli; echo "לשון הקודש מושהה — kli/ לא נארז"; exit 0; fi
tmp="$(mktemp -d)"
if [[ $# -ge 1 ]]; then cp "$1" "$tmp/kli.zip"
elif command -v gh >/dev/null && gh release download -R Hadabadra/KLI-MULON -p 'milon-klei-kodesh-*.otzplugin' -D "$tmp" --clobber 2>/dev/null; then mv "$tmp"/*.otzplugin "$tmp/kli.zip"
else
  url="$(curl -fsSL https://api.github.com/repos/Hadabadra/KLI-MULON/releases/latest | grep -o '"browser_download_url": *"[^"]*milon-klei-kodesh-[^"]*\.otzplugin"' | head -1 | sed 's/.*"\(http[^"]*\)"/\1/')"
  curl -fsSL "$url" -o "$tmp/kli.zip"
fi
rm -rf kli && mkdir -p kli
unzip -q "$tmp/kli.zip" -d kli
# 7.16.0 (#1123): נשארים רק הקבצים ש-shell/kli-native.js טוען (הרשימות FILES ו-PAGE_FILES שם)
keep="$(sed -n '/const FILES/,/];/p;/const PAGE_FILES/,/];/p' shell/kli-native.js | grep -o "'[a-z]*/[a-z0-9-]*'" | tr -d "'")"
mkdir -p "$tmp/keep/data" "$tmp/keep/js"
# 7.21.0 (#1135): הממשק המלא — הגרסה (במקום קריאת manifest.json) והסגנון המותאם
printf 'window.KK_VERSION="%s";\n' "$(sed -n 's/.*"version": *"\([0-9.]*\)".*/\1/p' kli/manifest.json | head -1)" > kli/js/version.js
node tools/kli-css.js kli/css/style.css "$tmp/keep/eyes.css" "$tmp/keep/orig.css"
for f in $keep; do cp "kli/$f.js" "$tmp/keep/$f.js"; done   # קובץ חסר = כישלון (set -e), ולא חבילה שבורה
grep -q 'board, prefs: PREFS' "$tmp/keep/js/app.js" || { echo "::error::חבילת לשון הקודש ישנה מ-4.34.0 — אין בה הנתונים לעמודות המקבילות ולהגדרות"; exit 1; }
rm -rf kli && mv "$tmp/keep" kli
echo "לשון הקודש חולץ ל-kli/ ($(du -sh kli | cut -f1))"
rm -rf "$tmp"
