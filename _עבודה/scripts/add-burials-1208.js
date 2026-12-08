// #750 — מקומות קבורה נוספים שמפורשים בכתוב (08/12/2026). הרצה חוזרת בטוחה: מוסיף רק מפתחות חסרים.
const fs = require('fs'); const f = 'guides/_shared/burials.js';
const src = fs.readFileSync(f, 'utf8'); const w = {}; new Function('window', src)(w);
const B = w.BURIALS, K = 'מפורש בכתוב';
const JER = [31.7735, 35.2357, 15], BL = [31.7054, 35.2024, 13], HEB = [31.5326, 35.0998, 14], SAM = [32.2766, 35.1955, 14], TIR = [32.2870, 35.3380, 14];
const add = {
  'people:שאול בן קיש': [
    { place: 'ביבש גלעד, תחת האשל (קבורה ראשונה)', kind: K, source: 'שמואל א לא, יג' },
    { place: 'בארץ בנימין בצלע, בקבר קיש אביו (העלה דוד את עצמותיו)', kind: K, source: 'שמואל ב כא, יד' }],
  'people:יהונתן בן שאול': [
    { place: 'ביבש גלעד, תחת האשל (קבורה ראשונה)', kind: K, source: 'שמואל א לא, יג' },
    { place: 'בארץ בנימין בצלע, בקבר קיש', kind: K, source: 'שמואל ב כא, יד' }],
  'people:גדעון (ירובעל)': [{ place: 'בקבר יואש אביו בעפרה אבי העזרי', kind: K, source: 'שופטים ח, לב' }],
  'people:תולע בן פואה': [{ place: 'בשמיר שבהר אפרים', kind: K, source: 'שופטים י, ב' }],
  'people:יפתח': [{ place: 'בערי גלעד', kind: K, source: 'שופטים יב, ז' }],
  'people:אבצן': [{ place: 'בבית לחם', kind: K, source: 'שופטים יב, י' }],
  'people:עבדון בן הלל': [{ place: 'בפרעתון בארץ אפרים, בהר העמלקי', kind: K, source: 'שופטים יב, טו' }],
  'people:יואב בן צרויה': [{ place: 'בביתו במדבר', kind: K, source: 'מלכים א ב, לד' }],
  'people:אחיתפל': [{ place: 'בקבר אביו, בעירו גילה', kind: K, source: 'שמואל ב יז, כג' }],
  'people:עשהאל בן צרויה': [{ place: 'בקבר אביו בבית לחם', kind: K, geo: BL, source: 'שמואל ב ב, לב', en: 'Bethlehem' }],
  'people:אשבעל': [{ place: 'בקבר אבנר בחברון', kind: K, geo: HEB, source: 'שמואל ב ד, יב', en: 'Tomb of Abner Hebron' }],
  'people:שלמה': [{ place: 'בעיר דוד אביו', kind: K, geo: JER, source: 'מלכים א יא, מג', en: 'City of David' }],
  'people:רחבעם': [{ place: 'עם אבותיו בעיר דוד', kind: K, geo: JER, source: 'מלכים א יד, לא', en: 'City of David' }],
  'people:עזיהו (מל׳ ב טו)': [{ place: 'עם אבותיו בשדה הקבורה אשר למלכים (בנפרד, כי היה מצורע)', kind: K, geo: JER, source: 'דברי הימים ב כו, כג' }],
  'people:אחז בן יותם': [
    { place: 'עם אבותיו בעיר דוד', kind: K, geo: JER, source: 'מלכים ב טז, כ' },
    { place: 'בעיר בירושלים, ולא בקברי מלכי ישראל', kind: K, geo: JER, source: 'דברי הימים ב כח, כז' }],
  'people:חזקיהו': [{ place: 'במעלה קברי בני דוד', kind: K, geo: JER, source: 'דברי הימים ב לב, לג', en: 'City of David' }],
  'people:מנשה בן יחזקיהו': [{ place: 'בגן ביתו, בגן עזא', kind: K, geo: JER, source: 'מלכים ב כא, יח' }],
  'people:יאשיהו': [{ place: 'בקברות אבותיו בירושלים', kind: K, geo: JER, source: 'דברי הימים ב לה, כד' }],
  'people:בעשא': [{ place: 'בתרצה', kind: K, geo: TIR, source: 'מלכים א טז, ו', en: 'Tell el-Farah North' }],
  'people:אחאב בן עמרי': [{ place: 'בשמרון', kind: K, geo: SAM, source: 'מלכים א כב, לז', en: 'Sebastia' }],
  'people:דבורה מינקת רבקה': [{ place: 'מתחת לבית אל, תחת האלון — ״אלון בכות״', kind: K, source: 'בראשית לה, ח' }],
};
let n = 0; for (const [k, v] of Object.entries(add)) if (!B[k]) { B[k] = v; n++; }
const head = src.slice(0, src.indexOf('window.BURIALS'));
fs.writeFileSync(f, head + 'window.BURIALS = ' + JSON.stringify(B, null, 0).replace(/\],"/g, '],\n"') + ';\n');
console.log('נוספו', n, 'סה״כ', Object.keys(B).length);
