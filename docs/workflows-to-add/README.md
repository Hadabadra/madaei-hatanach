# workflows שממתינים להוספה ידנית

ל-Claude אין הרשאה לדחוף קבצים לתיקייה `.github/workflows/` (הטוקן שלו בלי הרשאת `workflow`). לכן הם מחכים כאן.

## harvest-images.yml — תמונות חסרות (#750)
1. ב-GitHub: **Add file ← Create new file**, בשם `.github/workflows/harvest-images.yml`.
2. מדביקים את התוכן של [harvest-images.yml](harvest-images.yml) ← **Commit**.
3. **Actions ← הורדת תמונות חסרות ← Run workflow**: מדריך `animal`, ענף `work/6.21.0`.
4. בודקים את דף הבדיקה `_עבודה/out/images-animal.html`: כל תמונה מופיעה עם כותרת המקור. תמונה לא נכונה מוחקים ומתקנים את השאילתה ב-`tools/images/animal-queries.json`.

**למה דרך GitHub:** כל ממשקי ויקימדיה (וגם Openverse) חוסמים את שרתי הענן של Claude (שגיאה 429). משרתי GitHub זה עובד, וגם מהמחשב שלך: `pip install pillow` ואז `python tools/images/harvest-openverse.py animal tools/images/animal-queries.json`.

**שאילתות:** בקובץ `tools/images/<מדריך>-queries.json` שמים שם מדעי או אנגלי מדויק, ומילת חובה בכותרת (must). ערכים בלי זיהוי ודאי, יצורי אגדה ומושגים הלכתיים לא מקבלים תמונה בכוונה, כי תמונה שגויה מטעה יותר מהיעדר תמונה.
