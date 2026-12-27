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
else   # 7.28.0 (#1233): ״אוצר הלשון״ (מסונן, רק מילים שבספריית אוצריא) — שחרור קבוע, KLI-MULON tools/build-variant.js
  curl -fsSL --retry 3 https://github.com/Hadabadra/KLI-MULON/releases/download/otzar-halashon/otzar-halashon.otzplugin -o "$tmp/kli.zip"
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
# 7.29.0: גם ״קונקורדנציה״, לבחירה בהגדרות. רק נתונים וקוד; הסגנון משותף
if [[ $# -lt 1 ]]; then
  curl -fsSL --retry 3 https://github.com/Hadabadra/KLI-MULON/releases/download/concordance/konkordantzia.otzplugin -o "$tmp/conc.zip"
  rm -rf kli-conc && mkdir -p "$tmp/conc" kli-conc/js kli-conc/data && unzip -q "$tmp/conc.zip" -d "$tmp/conc"
  printf 'window.KK_VERSION="%s";\n' "$(sed -n 's/.*"version": *"\([0-9.]*\)".*/\1/p' "$tmp/conc/manifest.json" | head -1)" > "$tmp/conc/js/version.js"
  for f in $keep; do cp "$tmp/conc/$f.js" "kli-conc/$f.js"; done
  echo "קונקורדנציה חולצה ל-kli-conc/ ($(du -sh kli-conc | cut -f1))"
fi
echo "לשון הקודש חולץ ל-kli/ ($(du -sh kli | cut -f1))"
rm -rf "$tmp"
