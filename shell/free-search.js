// shell/free-search.js — מנוע החיפוש החופשי (#1266): שאלה בלשון רגילה → תשובה מן הכרטיסים או מאוצר הלשון.
// בלי DOM ובלי קריאות לאוצריא; רץ גם ב-Node (tools/free-search-bench.js). התצוגה והביצוע: shell/free-search-ui.js.
//
//   const fs = FreeSearch.create({ cats: [{ id, label, data, groups }], burials, lookup })
//   lookup(word) → { title, d, src, pre, sure } או { similar: [...] } או null — אוצר הלשון (MHKli.lookup)
//   await fs.ask(text, { bare }) → { kind, answer, source, name, catId, entry, field, near, note, more, act }
//     kind: entry כרטיס · field שדה בכרטיס · word אוצר הלשון · group קבוצת כרטיסים · choose כמה ערכים באותו שם ·
//           action פעולה · none נשאלה שאלה ולא נמצאה תשובה · pass זו לא שאלה, הזיהוי הרגיל ממשיך
//
// כלל: לא ממציאים. כל תשובה היא לשון הכרטיס או המילון, עם המקור. שדה ריק = ״לא כתוב בכרטיס״.
// הסלחנות לכתיב: looseHeb מ-shell/books-page.js, והמרחק והמקלדת ההפוכה מ-js/fuzzy.js של התוסף ״אברך״ (Hadabadra/Prayer-pointA).
(function(root, factory){
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FreeSearch = factory();
})(typeof self !== 'undefined' ? self : this, function(){
  'use strict';

  // ---------- אותיות וכתיב ----------
  const END = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  const bare = s => String(s == null ? '' : s).replace(/[\u0591-\u05BD\u05BF-\u05C7]/g, '');
  const clean = s => bare(s).replace(/[־–—\-]/g, ' ').replace(/["'׳״`´’‘“”]/g, '').replace(/[?!.,:;()\[\]…]/g, ' ').replace(/\s+/g, ' ').trim();
  const norm = s => clean(String(s == null ? '' : s).replace(/\([^)]*\)/g, ' ')).replace(/[ךםןףץ]/g, c => END[c]);
  const loose = s => norm(s).split(' ').filter(Boolean).map(w => w[0] + w.slice(1).replace(/[ויא]/g, '').replace(/(.)\1+/g, '$1')).join(' ');
  const SAME = ['אעה', 'טת', 'כחק', 'סש', 'בו', 'סצ', 'גז', 'סז'];
  const sub = (a, b) => a === b ? 0 : SAME.some(g => g.includes(a) && g.includes(b)) ? .5 : 1;
  const gap = (s, i) => 'וי'.includes(s[i]) || s[i] === s[i - 1] ? .5 : 1;
  function dist(a, b){
    const d = [[0]];
    for (let i = 1; i <= a.length; i++) d[i] = [d[i - 1][0] + gap(a, i - 1)];
    for (let j = 1; j <= b.length; j++) d[0][j] = d[0][j - 1] + gap(b, j - 1);
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++){
      d[i][j] = Math.min(d[i - 1][j] + gap(a, i - 1), d[i][j - 1] + gap(b, j - 1), d[i - 1][j - 1] + sub(a[i - 1], b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + .5);
    }
    return d[a.length][b.length];
  }
  const limit = n => n <= 2 ? 0 : n === 3 ? .5 : n <= 6 ? 1 : 1.5;
  const KEYS = { t: 'א', c: 'ב', d: 'ג', s: 'ד', v: 'ה', u: 'ו', z: 'ז', j: 'ח', y: 'ט', h: 'י', f: 'כ', k: 'ל', n: 'מ', b: 'נ', x: 'ס', g: 'ע', p: 'פ', m: 'צ', e: 'ק', r: 'ר', a: 'ש', ',': 'ת', l: 'ך', o: 'ם', i: 'ן', ';': 'ף', '.': 'ץ', w: "'", q: '/' };
  const keyboard = s => s.toLowerCase().replace(/[a-z,;.]/g, c => KEYS[c]);

  // ---------- עברית באותיות אנגליות: שלד העיצורים ----------
  const LAT = [['sch', 'Š'], ['tch', 'C'], ['sh', 'Š'], ['ch', 'X'], ['kh', 'X'], ['tz', 'C'], ['ts', 'C'], ['th', 'T'], ['ph', 'P'], ['ck', 'K'],
    ['b', 'B'], ['v', 'B'], ['w', ''], ['c', 'K'], ['k', 'K'], ['q', 'K'], ['d', 'D'], ['f', 'P'], ['p', 'P'], ['g', 'G'], ['j', ''], ['h', ''], ['y', ''], ['l', 'L'], ['m', 'M'], ['n', 'N'], ['r', 'R'], ['s', 'S'], ['t', 'T'], ['x', 'KS'], ['z', 'Z']];
  const HEBK = { 'ב': ['B'], 'ג': ['G'], 'ד': ['D'], 'ו': ['', 'B'], 'ז': ['Z'], 'ח': ['X', ''], 'ט': ['T'], 'כ': ['X', 'K'], 'ל': ['L'], 'מ': ['M'], 'נ': ['N'], 'ס': ['S'], 'פ': ['P'], 'צ': ['C'], 'ק': ['K'], 'ר': ['R'], 'ש': ['Š', 'S'], 'ת': ['T'] };
  const dedup = s => s.replace(/(.)\1+/g, '$1');
  function latKey(w){
    let o = '';
    for (let i = 0; i < w.length;){ const m = LAT.find(x => w.startsWith(x[0], i)); if (m){ o += m[1]; i += m[0].length; } else i++; }
    return dedup(o);
  }
  function hebKeys(n){
    let a = [''];
    for (const c of n.replace(/ /g, '')){ const k = HEBK[c]; if (k && a.length <= 16) a = [].concat(...k.map(x => a.map(p => p + x))); else if (k) a = a.map(p => p + k[0]); }
    return [...new Set(a.map(dedup))];
  }

  // שמות באנגלית שאינם תעתיק. כל יעד הוא שם או כינוי שקיים בכרטיסים (נבדק ב-tools/free-search-bench.js)
  const EN = {};
  ('lion:אריה|bear:דוב|wolf:זאב|fox:שועל|leopard:נמר|camel:גמל|donkey:חמור|horse:סוס|mule:פרד|ox:שור|bull:שור|cow:פרה|sheep:כבש|lamb:כבש|goat:עז|deer:איל|gazelle:צבי|hare:ארנבת|rabbit:ארנבת|hyrax:שפן|coney:שפן|dog:כלב|cat:חתול|mouse:עכבר|elephant:פיל|monkey:קוף|eagle:נשר|vulture:נשר|dove:יונה|raven:עורב|crow:עורב|stork:חסידה|ostrich:בת היענה|quail:שליו|peacock:טווס|hoopoe:דוכיפת|sparrow:דרור|snake:נחש|serpent:נחש|frog:צפרדע|scorpion:עקרב|spider:עכביש|ant:נמלה|bee:דבורה|locust:ארבה|crocodile:תנין|leviathan:לויתן|' +
   'wheat:חיטה|barley:שעורה|grape:גפן|vine:גפן|fig:תאנה|pomegranate:רימון|olive:זית|date palm:תמר|palm:תמר|citron:אתרוג|myrtle:הדס|willow:ערבה|cedar:ארז|oak:אלון|acacia:שיטה|almond:שקד|walnut:אגוז|apple:תפוח|carob:חרוב|hyssop:אזוב|mustard:חרדל|garlic:שום|onion:בצל|cucumber:קישוא|lentil:עדשה|flax:פשתן|asparagus:אספרגוס|frankincense:לבונה|myrrh:מור|saffron:כרכום|cinnamon:קינמון|honey:דבש|gold:זהב|silver:כסף|copper:נחושת|iron:ברזל|sapphire:ספיר|emerald:ברקת|menorah:מנורה|laver:כיור|' +
   'abraham:אברהם|isaac:יצחק|jacob:יעקב|joseph:יוסף|moses:משה|aaron:אהרן|miriam:מרים|joshua:יהושע|caleb:כלב|samson:שמשון|samuel:שמואל|saul:שאול|david:דוד|solomon:שלמה|jonathan:יונתן|elijah:אליהו|eliyahu:אליהו|eli:עלי|elisha:אלישע|isaiah:ישעיהו|jeremiah:ירמיהו|ezekiel:יחזקאל|jonah:יונה|daniel:דניאל|ezra:עזרא|nehemiah:נחמיה|mordecai:מרדכי|esther:אסתר|haman:המן|ruth:רות|boaz:בועז|naomi:נעמי|noah:נח|adam:אדם הראשון|eve:חוה|cain:קין|abel:הבל|seth:שת|methuselah:מתושלח|enoch:חנוך|sarah:שרה|rebecca:רבקה|rebekah:רבקה|rachel:רחל|leah:לאה|judah:יהודה|benjamin:בנימין|reuben:ראובן|simeon:שמעון|levi:לוי|esau:עשו|ishmael:ישמעאל|lot:לוט|balaam:בלעם|korah:קרח|deborah:דבורה|gideon:גדעון|jephthah:יפתח|hezekiah:חזקיהו|josiah:יאשיהו|ahab:אחאב|jezebel:איזבל|nebuchadnezzar:נבוכדנצר|job:איוב|rabbi:רבי|rebbi:רבי|rabbi judah the prince:רבי|rabbi akiva:רבי עקיבא|rabbi meir:רבי מאיר|rava:רבא|abaye:אביי|' +
   'jerusalem:ירושלים|hebron:חברון|jericho:יריחו|bethlehem:בית לחם|beersheba:באר שבע|beer sheba:באר שבע|shechem:שכם|shiloh:שילה|tiberias:טבריה|jaffa:יפו|gaza:עזה|sodom:סדום|nineveh:נינוה|babylon:בבל|damascus:דמשק|egypt:מצרים|jordan:נהר הירדן|jordan river:נהר הירדן|dead sea:ים המלח|mount sinai:הר סיני|sinai:הר סיני|mount nebo:הר נבו|mount tabor:הר תבור|mount carmel:הר הכרמל|goshen:גושן|assyria:אשור|euphrates:נהר פרת|nile:נילוס|borders of israel:גבולות הארץ|borders of the land:גבולות הארץ|borders of the land of israel:גבולות הארץ')
    .split('|').forEach(p => { const i = p.indexOf(':'); EN[p.slice(0, i)] = p.slice(i + 1); });

  // ---------- השאלות ----------
  const HE_WORDS = { ma: 'מה', mah: 'מה', ze: 'זה', zeh: 'זה', zot: 'זאת', mi: 'מי', haya: 'היה', hayta: 'היתה', hu: 'הוא', hi: 'היא', eifo: 'איפה', eyfo: 'איפה', efo: 'איפה', heichan: 'היכן', heychan: 'היכן', hechan: 'היכן', gar: 'גר', nolad: 'נולד', kavur: 'קבור', met: 'מת', aba: 'אבא', abba: 'אבא', ima: 'אמא', imma: 'אמא', shel: 'של', perush: 'פירוש', pirush: 'פירוש', hamila: 'המילה', mila: 'מילה', patach: 'פתח', ptach: 'פתח', tiftach: 'תפתח', hagdarot: 'הגדרות', matzav: 'מצב', kehe: 'כהה', bahir: 'בהיר' };
  const BE = '(?:(?:היה|היתה|הייתה|היו|הוא|היא|הם|זה|זו|נמצא|נמצאת)\\s+)*';
  const WH = '(?:איפה|היכן|איפא|(?:ב|ל|מ)?(?:איזו|איזה|אילו)\\s+(?:עיר|מקום|ארץ|ישוב|יישוב))';
  const verb = v => [new RegExp('^' + WH + '\\s+' + BE + '(?:' + v + ')\\s+(?:של\\s+)?(.+)$'), new RegExp('^' + WH + '\\s+' + BE + '(.+?)\\s+' + BE + '(?:' + v + ')$')];
  const kin = v => [new RegExp('^מי\\s+' + BE + '(?:' + v + ')\\s+(?:של\\s+)?(.+)$'), new RegExp('^(?:מה|איך)\\s+(?:היה\\s+)?(?:שמו|שמה|שם|שמות|קראו|קוראים)\\s+(?:של\\s+|ל)?(?:' + v + ')\\s+(?:של\\s+)?(.+)$')];
  const FIELDS = [
    ['burialPlace', verb('קבור|קבורה|קבורים|נקבר|נקברה|קברו|קברה|הקבר|קבר|מקום קבורתו|מקום קבורתה')],
    ['birthPlace', verb('נולד|נולדה|נולדו')],
    ['deathPlace', verb('מת|מתה|נפטר|נפטרה|מקום פטירתו')],
    ['dwelling', verb('גר|גרה|גרו|דר|דרה|חי|חיה|התגורר|התגוררה|מתגורר|ישב|ישבה|פעל|פעלה|לימד')],
    ['refs', verb('כתוב על|כתוב|נזכר|נזכרת|נזכרו|מוזכר|מוזכרת|מופיע|מופיעה')],
    ['father', kin('אביו|אביה|אבא|האבא|האב|אבי')], ['mother', kin('אמו|אמה|אימו|אימה|אמא|האמא|האם')],
    ['spouses', kin('אשתו|אשת|האישה|האשה|נשותיו|נשיו|הנשים|בעלה|הבעל')],
    ['children', kin('בניו|בניה|ילדיו|ילדיה|הבנים|הבן|הבת|בתו|בתה|הילדים|בנו|בנה|בני|ילדי|בנותיו|הבנות')],
    ['siblings', kin('אחיו|אחיה|האחים|אחותו|אחותה|האחות')],
    ['teacher', kin('רבו|הרב|רבותיו|המורה')], ['student', kin('תלמידו|תלמידיו|התלמידים|תלמידי')],
    ['age', [/^(?:בן|בת) כמה\s+(?:היה\s+|היתה\s+|הייתה\s+)?(.+?)(?:\s+(?:במותו|במותה|כשמת|כשמתה|כשנפטר))?$/, /^כמה שנים\s+(?:חי|חיה|חיתה)\s+(.+)$/, /^באיזה גיל\s+(?:מת|מתה|נפטר|נפטרה)\s+(.+)$/]],
    ['tribe', [/^(?:מ|ל|ב)?איזה שבט\s+(?:היה\s+|היתה\s+|הוא\s+|היא\s+|שייך\s+)*(.+)$/, /^מה\s+(?:היה\s+)?(?:השבט|שבטו|שבטה)\s+(?:של\s+)?(.+)$/]],
    ['dor', [/^(?:מ|ב)?(?:איזה|איזו)\s+(?:דור|תקופה)\s+(?:היה\s+|היתה\s+|חי\s+|חיה\s+|פעל\s+)*(.+)$/, /^מתי\s+(?:חי|חיה|פעל|פעלה)\s+(.+)$/]],
    ['roles', [/^מה\s+(?:היה\s+|היו\s+)?(?:תפקידו|תפקידה|התפקיד|תפקידיו)\s+(?:של\s+)?(.+)$/]]
  ];
  const WORD = [/^(?:(?:מה|מהו|מהי|מהם)\s+)?(?:ה)?(?:פירושה|פירושו|פירוש|פרושה|פרושו|פרוש|משמעותה|משמעותו|משמעות|מובן)\s+(?:של\s+)?(?:ה?(?:מילה|מלה|מושג|ביטוי|מונח)\s+)?(?:של\s+)?(.+)$/,
    /^מה\s+(?:זה\s+|זאת\s+)?(?:אומר|אומרת|מובנה של|מובנו של)\s+(?:(?:ה)?(?:מילה|מלה|מושג|ביטוי|מונח)\s+)?(.+)$/, /^מה\s+(?:זה|זו|זאת)\s+(?:ה)?(?:מילה|מלה|מושג)\s+(.+)$/];
  const WHAT = /^(?:מה\s+(?:זה|זאת|זו|הוא|היא|הם|הן|אלו|אלה)|מהו|מהי|מהם|מהן|ספר לי על|ספרי לי על|מידע על|הסבר על)\s+(.+)$/;
  const WHO = /^(?:מי\s+(?:(?:זה|זאת|זו|היה|היתה|הייתה|הוא|היא|היו|הם|הן)\s+)+|(?:מיהו|מיהי|מיהם)\s+)(.+)$/;
  const WHERE = new RegExp('^' + WH + '\\s+' + BE + '(?:שוכן\\s+|שוכנת\\s+|נמצאים\\s+)?(.+)$');
  const HOW = /^(?:כמה|למה|מדוע|איך|כיצד|מתי|האם|איזה|איזו|אילו)\s+(.+)$/;
  const EN_F = [
    ['field:father', /^who (?:was|is) (?:the )?(?:father of (.+)|(.+?)s father)$/], ['field:mother', /^who (?:was|is) (?:the )?(?:mother of (.+)|(.+?)s mother)$/],
    ['field:spouses', /^who (?:was|is|were) (?:the )?(?:(?:wife|wives|husband) of (.+)|(.+?)s (?:wife|husband))$/], ['field:children', /^who (?:was|is|were) (?:the )?(?:(?:sons?|children) of (.+)|(.+?)s (?:sons?|children))$/],
    ['field:burialPlace', /^where (?:was|is) (.+?) buried$/], ['field:birthPlace', /^where was (.+?) born$/], ['field:deathPlace', /^where did (.+?) die$/], ['field:dwelling', /^where did (.+?) (?:live|dwell)$/],
    ['field:age', /^how old was (.+?)(?: when (?:he|she) died)?$/], ['field:tribe', /^(?:what|which) tribe (?:was|is) (.+?)(?: from)?$/], ['field:dor', /^when did (.+?) live$/],
    ['word', /^what (?:is|does) (?:the )?(?:meaning of (?:the word )?(.+)|(?:the word )?(.+?) mean)$/],
    ['who', /^(?:who|whos) (?:(?:is|was|were|are) )?(?:the )?(.+)$/], ['where', /^(?:where|wheres) (?:(?:is|was|are) )?(?:the )?(.+)$/], ['what', /^(?:what|whats) (?:is|was|are|were) (?:an? |the )?(.+)$/], ['what', /^tell me about (?:the )?(.+)$/], ['how', /^(?:how|why|when|which|what) (.+)$/]
  ];
  const LABEL = { dwelling: 'מקום מגורים', birthPlace: 'מקום הלידה', deathPlace: 'מקום הפטירה', burialPlace: 'מקום הקבורה', father: 'האב', mother: 'האם', spouses: 'בן או בת הזוג', children: 'הילדים', siblings: 'האחים', age: 'שנות חייו', tribe: 'השבט', dor: 'התקופה', roles: 'התפקיד', teacher: 'רבו', student: 'תלמידיו', refs: 'היכן נזכר' };

  function frame(q){   // השאלה → { t, field, x, strong }
    let m;
    for (const [f, rs] of FIELDS) for (const r of rs) if ((m = q.match(r))) return { t: 'field', field: f, x: m[1], strong: true };
    for (const r of WORD) if ((m = q.match(r))) return { t: 'word', x: m[1], strong: true };
    if ((m = q.match(WHAT))) return { t: 'what', x: m[1], strong: true };
    if ((m = q.match(WHO))) return { t: 'who', x: m[1], strong: true };
    if ((m = q.match(WHERE))) return { t: 'where', x: m[1], strong: true };
    if ((m = q.match(/^מה\s+(.+)$/))) return { t: 'what', x: m[1], weak: true };
    if ((m = q.match(/^מי\s+(.+)$/))) return { t: 'who', x: m[1], weak: true };
    if (/^כמה /.test(q)) return { t: 'how', x: q.slice(5), strong: true };
    if ((m = q.match(HOW))) return { t: 'how', x: m[1], weak: true };
    return null;
  }
  function frameEn(q){
    for (const [t, r] of EN_F){ const m = q.match(r); if (m){ const x = m[1] || m[2]; return t.startsWith('field:') ? { t: 'field', field: t.slice(6), x, strong: true, en: true } : { t, x, strong: true, en: true }; } }
    return null;
  }
  // מילים שנכתבו מחוברות: ״מהזה אספרגוס״, ״מהזהשחל״
  const split = q => q.replace(/^(מה|מי|איפה|היכן)(זה|זאת|זו)(?=\s|[א-ת]{3})\s*/, '$1 $2 ').replace(/^מי(היה|היתה)\s+/, 'מי $1 ').replace(/^מהה?(פירוש|פרוש|משמעות)/, 'מה $1').replace(/^(איפה|היכן)(?=[א-ת]{3})/, '$1 ');
  const POLITE = /^(?:(?:אפשר|אשמח|רציתי|אני רוצה|תוכל|תוכלי|אולי)\s+(?:לדעת|לשאול|להבין|להגיד לי|לומר לי)|תגיד לי|תגידי לי|אמור לי|שאלה|היי|שלום|בבקשה|please|can you tell me|do you know)\s+/;
  const TAIL = /\s+(?:בבקשה|תודה|please)$/;

  // ---------- פעולות ----------
  const TANAKH = 'בראשית שמות ויקרא במדבר דברים יהושע שופטים ישעיהו ירמיהו יחזקאל הושע יואל עמוס עובדיה יונה מיכה נחום חבקוק צפניה חגי זכריה מלאכי תהלים משלי איוב רות איכה קהלת אסתר דניאל עזרא נחמיה'.split(' ').concat(['שמואל א', 'שמואל ב', 'מלכים א', 'מלכים ב', 'שיר השירים', 'דברי הימים א', 'דברי הימים ב']);
  const BOOK_AS = { 'תהילים': 'תהלים', 'ישעיה': 'ישעיהו', 'ירמיה': 'ירמיהו', 'שהש': 'שיר השירים', 'מגילת אסתר': 'אסתר', 'מגילת רות': 'רות', 'מגילת איכה': 'איכה' };
  const BAVLI = ['ברכות', 'שבת', 'עירובין', 'פסחים', 'שקלים', 'ראש השנה', 'יומא', 'סוכה', 'ביצה', 'תענית', 'מגילה', 'מועד קטן', 'חגיגה', 'יבמות', 'כתובות', 'נדרים', 'נזיר', 'סוטה', 'גיטין', 'קידושין', 'בבא קמא', 'בבא מציעא', 'בבא בתרא', 'סנהדרין', 'מכות', 'שבועות', 'עבודה זרה', 'הוריות', 'זבחים', 'מנחות', 'חולין', 'בכורות', 'ערכין', 'תמורה', 'כריתות', 'מעילה', 'תמיד', 'נדה'];
  const OPEN = /^(?:(?:אפשר|תוכל|נא|בבקשה)\s+)?(?:פתח|תפתח|פתחי|תפתחי|לפתוח|פתיחת|הצג|תציג|להציג|עבור ל|תעבור ל|לך ל|open|show|go to)\s*(?:לי\s+)?(?:את\s+)?(?:the\s+)?(.+)$/;
  const PAGES = [['settings', /^(?:ה)?(?:הגדרות|הגדרת|העדפות|settings|preferences)$/], ['kli', /^(?:ה)?(?:אוצר הלשון|מילון)$/], ['books', /^(?:ה)?ספרים וסופרים$/], ['dates', /^(?:ה)?(?:ערך היום|היום בתנך)$/], ['periods', /^(?:ה)?(?:תקופות|שנות דור ודור)$/], ['personal', /^(?:ה)?אזור האישי(?: שלי)?$/], ['reader', /^(?:ה)?(?:מצב (?:ה)?קריאה|קריאה ולימוד)$/]];
  const PREFS = [
    ['theme', 'dark', 'צבעי התוסף: כהה', /^(?:(?:עבור|תעבור|תעביר|העבר|שנה|תשנה|הפעל|תפעיל|שים|תשים)\s+)?(?:ל|את ה)?(?:(?:מצב|ערכת|צבעים|צבע|רקע|תצוגה|מראה|ערכת צבעים)\s+)?(?:כהה|כהים|חשוך|לילה)$|^(?:switch to |turn on )?dark(?: mode| theme)?$/],
    ['theme', 'plain', 'צבעי התוסף: בהיר נקי', /^(?:(?:עבור|תעבור|תעביר|העבר|שנה|תשנה|הפעל|תפעיל|שים|תשים)\s+)?(?:ל|את ה)?(?:(?:מצב|ערכת|צבעים|צבע|רקע|תצוגה|מראה|ערכת צבעים)\s+)?(?:בהיר|בהירים|יום)$|^(?:switch to |turn on )?light(?: mode| theme)?$/],
    ['theme', 'otzaria', 'צבעי התוסף: כמו באוצריא', /^(?:מצב|צבעים|ערכת צבעים|תצוגה)\s+(?:כמו|של|לפי|תואם ל)\s*(?:ב)?אוצריא$/],
    ['scale', '+10', 'הגדלת הכתב ב־10%', /^(?:הגדל|תגדיל|להגדיל|הגדלת)\s+(?:לי\s+)?(?:את\s+)?(?:ה)?(?:כתב|אותיות|טקסט|גופן)$|^(?:כתב|אותיות|טקסט)\s+(?:יותר\s+)?(?:גדול|גדולות)(?:\s+יותר)?$|^(?:bigger|larger|increase) (?:text|font)(?: size)?$/],
    ['scale', '-10', 'הקטנת הכתב ב־10%', /^(?:הקטן|תקטין|להקטין|הקטנת)\s+(?:לי\s+)?(?:את\s+)?(?:ה)?(?:כתב|אותיות|טקסט|גופן)$|^(?:כתב|אותיות|טקסט)\s+(?:יותר\s+)?(?:קטן|קטנות)(?:\s+יותר)?$|^(?:smaller|decrease) (?:text|font)(?: size)?$/],
    ['guideView', 'table', 'המדריכים יוצגו כטבלה', /^(?:תצוגת|מצב|הצג כ|תצוגה כ)\s*טבלה$/], ['guideView', 'cards', 'המדריכים יוצגו ככרטיסיות', /^(?:תצוגת|מצב|הצג כ|תצוגה כ)\s*(?:כרטיסיות|כרטיסים)$/],
    ['density', 'compact', 'צפיפות התצוגה: צפוף', /^(?:תצוגה צפופה|מצב צפוף)$/], ['density', 'roomy', 'צפיפות התצוגה: מרווח', /^(?:תצוגה מרווחת|מצב מרווח)$/],
    ['uiLang', 'en', 'שפת הממשק: English', /^(?:(?:עבור|תעבור|שנה|תשנה)\s+)?(?:ל|שפה\s+)?אנגלית$|^(?:switch to )?english$/], ['uiLang', 'he', 'שפת הממשק: עברית', /^(?:(?:עבור|תעבור|שנה|תשנה)\s+)?(?:ל|שפה\s+)?עברית$|^(?:switch to )?hebrew$/]
  ];
  function bookRef(x){   // ״בראשית פרק ג פסוק ב״, ״ברכות דף ה״ → ספר ומקום לפתיחה באוצריא
    const sa = x.match(/^(?:שולחן ערוך|שוע)\s+(אורח חיים|יורה דעה|אבן העזר|חושן משפט)(?:\s+(?:סימן\s+)?([א-ת]{1,4}))?$/); if (sa) return { type: 'open', bookId: 'שולחן ערוך, ' + sa[1], loc: sa[2] ? 'סימן ' + sa[2] : '', ref: 'שולחן ערוך ' + sa[1] + (sa[2] ? ' ' + sa[2] : '') };
    const mi = x.match(/^משנה\s+(.+?)(?:\s+פרק\s+([א-ת]{1,3}))?$/); if (mi) return { type: 'open', bookId: 'משנה ' + mi[1], loc: mi[2] ? 'פרק ' + mi[2] : '', ref: 'משנה ' + mi[1] + (mi[2] ? ' ' + mi[2] : '') };
    let s = x.replace(/^(?:ספר|מסכת|חומש|גמרא)\s+/, ''); for (const k in BOOK_AS) if (s === k || s.startsWith(k + ' ')) s = BOOK_AS[k] + s.slice(k.length);
    const by = (list, unit) => { for (const b of list) if (s === b || s.startsWith(b + ' ')){ const m = s.slice(b.length).trim().match(/^(?:(?:פרק|דף|daf)\s+)?([א-ת]{1,3})?(?:\s+(?:פסוק\s+|עמוד\s+|ע)?[א-ת]{1,3})?$/); if (!m) return null; return { type: 'open', bookId: b, loc: m[1] ? unit + ' ' + m[1] : '', ref: b + (m[1] ? ' ' + m[1] : '') }; } return null; };
    return by(TANAKH, 'פרק') || by(BAVLI, 'דף');
  }

  // ---------- המנוע ----------
  const PERSON = { people: 1, amoraim: 1 };
  const PREFER = {
    what: { animal: 26, flora: 26, domem: 24, beithamikdash: 22, archaeology: 22, places: 16, people: 6, amoraim: 2 },
    who: { people: 30, amoraim: 28 }, where: { places: 34, beithamikdash: 14, archaeology: 10, people: 8, amoraim: 6 }, any: { people: 16, animal: 16, flora: 16, domem: 14, places: 16, beithamikdash: 14, archaeology: 12, amoraim: 10 }
  };
  const TITLES = /\s+(?:אבינו|רבנו|רבינו|המלך|הנביא|הכהן|אמנו|הצדיק)$/;
  const first = a => (a || []).find(Boolean);
  const asText = v => Array.isArray(v) ? v.filter(Boolean).join(', ') : String(v || '').trim();
  function cut(s, n){
    s = bare(asText(s)).replace(/\[([^\]]*)\]\(https?:[^)]*\)/g, '').replace(/\s+/g, ' ').trim(); if (s.length <= n) return s;
    const p = s.slice(0, n), i = Math.max(p.lastIndexOf('. '), p.lastIndexOf('; ')); return i > n * .4 ? p.slice(0, i + 1) : p.slice(0, p.lastIndexOf(' ')) + '…';
  }

  function create(ctx){
    let X = null;
    function index(){
      const sig = ctx.cats.map(c => (c.data || []).length).join(); if (X && X.sig === sig) return X;
      X = { sig, exact: new Map(), loose: new Map(), keys: [], lat: null };
      const put = (m, k, r) => { const a = m.get(k); if (a) a.push(r); else m.set(k, [r]); };
      for (const c of ctx.cats) for (const e of c.data || []){
        const junk = e.cat === 'sd-sfarim' ? 60 : e.unv ? 25 : PREFER.any[c.id] ? 0 : 12;
        const prom = Math.min(30, (e.verses || []).length * 3 + (e.mentions || 0)) - junk, seen = new Set();
        [e.name].concat(e.aliases || []).forEach((nm, i) => { const n = norm(nm); if (n.length < 2 || seen.has(n)) return; seen.add(n);
          const r = { e, c, n, via: i ? nm : '', prom, base: i ? 30 : 40 - (/\(/.test(nm) ? 4 : 0) }; put(X.exact, n, r); if (!/[a-z]/i.test(n)){ put(X.loose, loose(n), r); X.keys.push(r); } });
      }
      return X;
    }
    const score = (r, t) => r.base + r.prom + ((PREFER[t] || PREFER.any)[r.c.id] || 0) - (r.pen || 0);
    function rank(list, t){
      const best = new Map(); for (const r of list){ const s = score(r, t), o = best.get(r.e); if (!o || s > o.s) best.set(r.e, { r, s }); }
      return [...best.values()].sort((a, b) => b.s - a.s).map(x => Object.assign({ s: x.s }, x.r));
    }
    // שלבים: השם עצמו → בלי ה״א הידיעה או תואר → כתיב מלא/חסר → שגיאת כתיב אחת. מחזיר { hits, near }
    function byExact(x, t){
      const n = norm(x).replace(/^ר /, 'רבי '); const go = k => { let a = index().exact.get(k); if (a && t !== 'any') a = a.filter(r => r.e.cat !== 'sd-sfarim'); return a && a.length ? rank(a, t) : null; };
      return go(n) || (/^ה[א-ת]{3}/.test(n) && go(n.slice(1))) || (TITLES.test(clean(x)) && go(norm(clean(x).replace(TITLES, '')))) || (t === 'where' && ['נהר ', 'הר ', 'ימ ', 'נחל ', 'מדבר '].map(p => go(p + n)).find(Boolean)) || null;
    }
    function byNear(x, t, only){
      const okR = r => (t === 'any' || r.e.cat !== 'sd-sfarim') && (!only || r.c.id === only);
      const n = norm(x), l = loose(n), I = index(), pick = a => { const m = Math.min(...a.map(r => r.pen)); return rank(a.filter(r => r.pen <= m + .01).map(r => Object.assign({}, r, { pen: r.pen * 4 })), t); };
      if (n.length < 3) return null;
      let a = l.replace(/ /g, '').length > 1 ? (I.loose.get(l) || []).filter(okR).map(r => Object.assign({}, r, { pen: dist(n, r.n) })).filter(r => r.pen <= 1.5) : [];
      if (a.length) return pick(a);
      a = []; for (const r of I.keys){
        if (!okR(r) || Math.abs(r.n.length - n.length) > 2 || r.prom < -20 || (r.n[0] !== n[0] && r.n[1] !== n[1])) continue;
        const L = limit(Math.min(n.length, r.n.length)); if (!L) continue; const d = dist(n, r.n); if (d <= L) a.push(Object.assign({}, r, { pen: d }));
      }
      if (t === 'who') { const p = a.filter(r => PERSON[r.c.id]); if (p.length) a = p; }
      return a.length ? pick(a) : null;
    }
    function byLatin(x, t){
      const w = clean(x).toLowerCase().replace(/^(?:the|a|an) /, ''), en = EN[w] || EN[w.replace(/s$/, '')] || EN[w.replace(/ies$/, 'y')]; if (en) return { term: en };
      const I = index(), al = I.exact.get(w); if (al) return { hits: rank(al, t) };
      const ks = [latKey(w.replace(/^tch/, 't ch'))].filter(k => k.length > 1); if (!ks.length) return null;
      if (!I.lat){ I.lat = new Map(); for (const r of I.keys) if (r.prom > -20 && r.n.length < 25) for (const h of hebKeys(r.n)){ const a = I.lat.get(h); if (a) a.push(r); else I.lat.set(h, [r]); } }
      const vow = /^[aeiou]/.test(w), soft = /^[hyj]/.test(w), words = w.split(' ').length, vo = (w.match(/[ou]+/g) || []).length, vi = (w.match(/[iy]+|ee/g) || []).length;
      const tail = /i$/.test(w) ? /י$/ : /[ou]$/.test(w) ? /[והא]$/ : /ah?$/.test(w) ? /[האעחי]$/ : /e[iy]?$/.test(w) ? /[היא]$/ : null;
      const a = [].concat(...ks.map(k => I.lat.get(k) || [])).filter(r => r.n.split(' ').length === words && (!tail || tail.test(r.n)) && Math.abs(r.n.length - w.replace(/sh|ch|tz|ts|kh|th|ph/g, '#').length) <= 3
        && (vow ? /^[אעהי]/.test(r.n) : soft ? /^[היחאע]/.test(r.n) : !/^[אעהי]/.test(r.n)) && !(/[bcdfgklmnpqrstvxz]$|[cks]h$/.test(w) && /[יו]$/.test(r.n)))
        .map(r => Object.assign({}, r, { pen: 2 * Math.abs(vo - (r.n.slice(1).match(/ו/g) || []).length) + 4 * Math.abs(vi - (r.n.match(/י/g) || []).length) }));
      if (!a.length) return null;
      const want = t === 'who' ? a.filter(r => PERSON[r.c.id]) : t === 'where' ? a.filter(r => r.c.id === 'places') : a;
      return want.length ? { hits: rank(want, t), near: true } : null;
    }
    const lookup = async w => { try { return await ctx.lookup(w); } catch (e){ return { failed: true }; } };

    // ---------- תשובות ----------
    const cardSrc = r => 'כרטיס ״' + bare(r.e.name) + '״, מדריך ' + r.c.label;
    const more = (hits, skip) => (hits || []).filter(r => r.e !== skip).slice(0, 12).map(r => ({ name: r.e.name, catId: r.c.id, catLabel: r.c.label, entry: r.e }));
    function summary(r, t){
      const e = r.e, m = first(e.methods) || {}, sent = m.explanation || e.explanation || e.note || m.label || '';
      if (t === 'where' && r.c.id === 'places'){ const p = (e.methods || []).filter(x => x.modern); if (p.length) return cut(p[0].modern, 260) + (p.length > 1 ? ' (יש עוד ' + (p.length - 1) + ' שיטות זיהוי בכרטיס)' : ''); }
      if (r.c.id === 'people'){ const o = [asText(e.roles), e.father && 'אביו: ' + asText(e.father), e.tribe && 'שבט: ' + asText(e.tribe)].filter(Boolean); if (e.gender === 'נ') o.forEach((x, i) => { o[i] = x.replace(/^אביו/, 'אביה'); }); return cut(o.join(' · ') || sent, 260); }
      if (r.c.id === 'amoraim') return cut([e.role, e.dor, e.place && 'מקום: ' + e.place].filter(Boolean).join(' · ') + (m.explanation ? '. ' + m.explanation : ''), 300);
      return cut(sent, 280);
    }
    function entryAnswer(r, hits, t, near){
      const e = r.e, ref = first([].concat(e.verses || [], e.makorot || [], e.midrash || []).map(v => v && (v.ref || v.source))), m = first(e.methods) || {};
      const same = (hits || []).filter(h => h.e !== e && !!PERSON[h.c.id] === !!PERSON[r.c.id] && PERSON[r.c.id] && h.s > r.s - 8).length, note = [];
      if (r.via && norm(r.via) !== norm(e.name)) note.push('״' + bare(r.via) + '״ הוא כינוי או שם נוסף בכרטיס הזה');
      if (same) note.push('יש עוד ערכים בשם הזה, והם מופיעים למטה');
      if (/שנוי/.test(m.confidence || '') && !PERSON[r.c.id]) note.push('הזיהוי שנוי במחלוקת');
      if (e.unv) note.push('לא אומת');
      return { kind: 'entry', name: e.name, catId: r.c.id, catLabel: r.c.label, entry: e, answer: summary(r, t) || (ref ? 'נזכר ב' + ref : 'הפרטים בכרטיס'), source: cardSrc(r) + (ref ? ' · נזכר ב' + ref : ''), note: note.join(' · '), near: near ? (r.via || e.name) : '', more: more(hits, e) };
    }
    function fieldOf(r, f){   // { v, src } מן השדה עצמו, או null
      const e = r.e, am = r.c.id === 'amoraim', fs = (e.fieldSources || {})[f], rel = ty => (e.relations || []).filter(x => ty.includes(x.type));
      const fromRel = a => a.length ? { v: a.map(x => x.name).join(', '), src: a.map(x => x.source).filter(Boolean).join('; ') } : null;
      if (f === 'burialPlace'){
        const b = (ctx.burials || {})[r.c.id + ':' + e.name] || [], own = asText(am ? e.burial : e.burialPlace);
        if (own) return { v: own, src: fs || (b[0] && b[0].source) || '' }; return b.length ? { v: b.map(x => x.place + (x.kind ? ' (' + x.kind + ')' : '')).join('; '), src: b.map(x => x.source).filter(Boolean).join('; ') } : null;
      }
      if (f === 'refs'){ const a = [].concat(e.verses || [], e.makorot || [], e.midrash || []).map(v => v && (v.ref || v.source)).filter(Boolean); return a.length ? { v: [...new Set(a)].slice(0, 5).join('; ') + (a.length > 5 ? ' ועוד' : ''), src: '' } : null; }
      if (am){
        if (f === 'dwelling'){ const o = [e.place, e.yeshiva && 'ישיבתו: ' + e.yeshiva].filter(Boolean); return o.length ? { v: o.join(' · '), src: '' } : null; }
        if (f === 'dor') return e.dor ? { v: e.dor, src: '' } : null; if (f === 'roles') return e.role ? { v: e.role, src: '' } : null;
        return fromRel(rel({ father: ['אב'], mother: ['אם'], spouses: ['אשה', 'בעל'], children: ['בן', 'בת'], siblings: ['אח', 'אחות'], teacher: ['רב'], student: ['תלמיד'] }[f] || []));
      }
      if (f === 'teacher' || f === 'student') return fromRel(rel(f === 'teacher' ? ['רב'] : ['תלמיד']));
      const v = asText(f === 'dor' ? e.era : e[f]); return v ? { v, src: f === 'dor' ? 'לפי חלוקת המדריך לתקופות' : asText(fs) } : null;
    }
    // כמה אנשים באותו שם, ואין אחד שנזכר הרבה יותר מן האחרים — לא בוחרים בשביל השואל
    function peers(hits){
      const top = hits[0]; if (!top || !PERSON[top.c.id]) return [];
      const a = hits.filter(h => PERSON[h.c.id] && h.prom > -5); if (a.length < 2) return [];
      const rest = a.filter(h => h.e !== top.e), other = Math.max(...rest.map(h => h.via && !top.via ? h.prom / 2 : h.prom));
      if (/שם משותף/.test(asText(top.e.roles)) || rest.some(h => h.c.id !== top.c.id && h.prom >= 9)) return a;   // ״שמואל״: הנביא והאמורא
      return top.prom >= 12 && top.prom >= 2 * other ? [] : a;
    }
    // שמות ארוכים יותר שפותחים באותה מילה (״הלל״ ← ״הלל הזקן״) — לרשימת האפשרויות
    const longer = x => { const n = norm(x) + ' '; return rank(index().keys.filter(r => PERSON[r.c.id] && r.prom > -5 && r.n.startsWith(n)), 'who').slice(0, 4); };
    const choose = (a, lines, more1, o) => Object.assign({ kind: 'choose', name: '', answer: lines.join('\n') + (a.length > 10 ? '\nועוד ' + (a.length - 10) : ''), source: 'הכרטיסים שלמטה', note: 'יש כמה אנשים בשם הזה', near: '', more: more1 }, o);
    function fieldAnswer(hits, f, near){
      const ps = hits.filter(h => PERSON[h.c.id] || f === 'refs' || f === 'tribe'); if (!ps.length) return null;
      const top = ps[0], close = peers(ps), got = close.slice(0, 10).map(h => ({ h, f: fieldOf(h, f) })).filter(x => x.f);
      if (got.length) return choose(close, got.map(x => bare(x.h.e.name) + (x.h.c.id === 'amoraim' ? ' (תלמוד)' : '') + ': ' + cut(x.f.v, 120)), more(close), { field: f, label: LABEL[f], near: near ? top.via || top.e.name : '' });
      const x = fieldOf(top, f), base = { field: f, label: LABEL[f], name: top.e.name, catId: top.c.id, catLabel: top.c.label, entry: top.e, near: near ? top.via || top.e.name : '', more: more(ps, top.e) };
      if (!x) return Object.assign(base, { kind: 'none', why: 'field', more: more(ps) });
      return Object.assign(base, { kind: 'field', answer: LABEL[f] + ': ' + cut(x.v, 300), source: cardSrc(top) + (x.src ? ' · ' + x.src : ''), note: [top.via && norm(top.via) !== norm(top.e.name) ? '״' + bare(top.via) + '״: ' + bare(top.e.name) : '', top.e.unv ? 'לא אומת' : ''].filter(Boolean).join(' · ') });
    }
    function groupAnswer(x){
      const n = norm(x).replace(/^ה(?=[א-ת]{4})/, '').replace(/ארצ ישראל$/, 'הארצ'); if (n.length < 4) return null;
      for (const c of ctx.cats) for (const g of c.groups || []) if (norm(g.label) === n){
        const a = (c.data || []).filter(e => e.cat === g.id); if (!a.length) continue;
        return { kind: 'group', name: g.label, catId: c.id, catLabel: c.label, groupId: g.id, answer: g.blurb || g.label, source: 'מדריך ' + c.label + ', קבוצת ״' + g.label + '״ (' + a.length + ' כרטיסים)', note: '', more: a.map(e => ({ name: e.name, catId: c.id, catLabel: c.label, entry: e })) };
      }
      return null;
    }
    const NOT_SAME = /^אבולוצי/;   // אוצר הלשון מפנה מכאן ל״אבלציה״, מילה אחרת
    async function wordAnswer(x, close){
      const w = clean(x); if (!w || w.split(' ').length > 3 || NOT_SAME.test(w)) return null;
      const EMPTY = /^(?:שם עצם|שם פרטי|שם תואר|תואר|פועל|מילת \S+)[.;, ]*(?:זכר|נקבה)?$/; let g = await lookup(w); if (g && g.d && EMPTY.test(g.d.trim())) g = null; if (!g) return null; if (g.failed) return { failed: true };
      const mk = (g, word, near) => { const alt = /^כתיב (?:מלא|חסר) של [«"״]([^»"״]+)[»"״]:?\s*/.exec(g.d || ''); return { kind: 'word', name: g.title || word, word, answer: (g.pre ? g.pre + '׳ + ' : '') + bare(alt ? alt[1] : g.title || word) + ': ' + cut(alt ? g.d.slice(alt[0].length) : g.d, 300), source: 'אוצר הלשון' + (g.src ? ' · ' + g.src : ''), note: alt ? 'המילה עצמה לא נמצאה. זה הפירוש של הכתיב הקרוב ״' + alt[1] + '״' : '', near: near ? g.title || word : '', pre: g.pre || '', alt: alt ? alt[1] : '', more: [] }; };
      if (g.d) return close ? null : mk(g, w);
      if (!close) return null;
      const n = norm(w), a = (g.similar || []).filter(s => !/["״]/.test(s)).map(s => ({ s, d: dist(n, norm(s)) })).filter(o => o.d <= (n.length >= 6 ? 1 : .5)).sort((p, q) => p.d - q.d);
      if (!a.length || a[1] && a[1].d === a[0].d) return null;
      const h = await lookup(a[0].s); return h && h.d && !h.pre ? mk(h, a[0].s, true) : null;
    }

    // כתיב קרוב: הבדל של כתיב (מלא/חסר, אותיות דומות) או טעות אחת במילה ארוכה — תשובה. פחות מזה — רק ״אולי הכוונה״
    const sure = (a, x) => a && (a[0].pen <= 2.01 || norm(x).length >= 6 && a[0].pen <= 4.01);
    const maybe = a => ({ kind: 'none', why: 'maybe', more: more((a || []).filter(r => r.pen <= 4.01).slice(0, 5)) });
    async function solve(f){   // שאלה מפוענחת → תשובה, או null
      const lat = /[a-z]/i.test(f.x) && !/[א-ת]/.test(f.x); let x = f.x, hits = null, near = false, t = f.t === 'field' ? (f.field === 'refs' ? 'any' : 'who') : f.t;
      if (f.t === 'how') return null;
      if (lat){ const r = byLatin(x, t); if (!r) return null; if (r.term) x = r.term; else { hits = r.hits; near = !!r.near; if (near && f.en && hits[0].pen) return f.t === 'what' ? null : maybe(hits.map(h => Object.assign({}, h, { pen: 0 }))); if (near && hits[0].pen > 4) return maybe(hits.map(h => Object.assign({}, h, { pen: 0 }))); } }
      if (f.t === 'field'){
        hits = hits || byExact(x, t); let a = hits && fieldAnswer(hits, f.field, near); if (a) return a;
        hits = byNear(x, t); return hits && (sure(hits, x) ? fieldAnswer(hits, f.field, true) : maybe(hits));
      }
      hits = hits || byExact(x, t);
      const g = f.t !== 'who' && !near && groupAnswer(x);
      if (g && hits && !PREFER.any[hits[0].c.id]) return g;   // ״גבולות הארץ״ — קבוצה שלמה, לפני כרטיס יחיד במדריך מסכת
      let w = null, failed = false; const word = async close => { const r = await wordAnswer(x, close); if (r && r.failed){ failed = true; return null; } return r; };
      const withCards = (r, a) => { r.more = more(a); return r; };
      if (f.t === 'word' && !near){ w = await word(false); if (w && !(w.pre && hits)) return withCards(w, hits); }
      if (hits && t === 'what' && PERSON[hits[0].c.id] && hits[0].prom < 15 && !lat){ w = await word(false); if (w && !w.pre) return withCards(w, hits); }
      if (hits){
        if (t === 'who' && !PERSON[hits[0].c.id] && f.weak) return null;
        if (t === 'where' && hits[0].c.id !== 'places'){
          const pl = !lat && byNear(x, t, 'places'); if (pl && pl.length && pl[0].pen <= 4) return entryAnswer(pl[0], pl, t, true);
          if (PERSON[hits[0].c.id]) return fieldAnswer(hits, 'dwelling', near); if (!/^(?:beithamikdash|archaeology)$/.test(hits[0].c.id)) return { kind: 'none', why: 'where', more: more(hits) }; }
        const ps = t === 'who' ? peers(hits) : []; if (ps.length) return choose(ps, ps.slice(0, 10).map(h => bare(h.e.name) + ': ' + cut(summary(h, t) || 'נזכר ב' + ((first(h.e.verses) || {}).ref || 'כרטיס'), 110)), more(ps.concat(longer(x))), { near: near ? hits[0].via || hits[0].e.name : '' });
        return entryAnswer(hits[0], hits, t, near);
      }
      if (g) return g;
      if (t === 'what' && f.strong){ w = await word(false); if (w && w.alt){ const a = byExact(w.alt, t); if (a) return entryAnswer(a[0], a, t, true); } if (w && !w.pre) return w; const p = w, a = byNear(x, t); if (sure(a, x)) return entryAnswer(a[0], a, t, true); if (p) return p; w = await word(true); if (w) return w; if (a && !failed) return maybe(a); }
      else if (f.t !== 'word' && f.strong || f.bare){ const a = byNear(x, t); if (a && (t !== 'who' || PERSON[a[0].c.id])) return sure(a, x) ? entryAnswer(a[0], a, t, true) : maybe(a); }
      if ((f.t === 'word' || t === 'what') && f.strong){ w = await word(true); if (w) return w; if (f.t === 'word'){ const a = byNear(x, 'what'); if (a) return sure(a, x) ? entryAnswer(a[0], a, 'what', true) : maybe(a); } }
      return failed ? { kind: 'none', why: 'dict', more: [] } : null;
    }
    async function action(q){
      for (const [key, val, label, re] of PREFS) if (re.test(q)) return { kind: 'action', act: { type: 'pref', key, val, label }, answer: label, source: '', more: [] };
      const m = q.match(OPEN), x = m && m[1].replace(/^ל(?=הגדרות|מדריך)/, ''), page = s => { const p = PAGES.find(y => y[1].test(s)); return p && { kind: 'action', act: { type: p[0] === 'settings' ? 'settings' : 'page', page: p[0], label: s }, answer: 'פתיחת ' + s, more: [] }; };
      if (!m) return /^(?:הגדרות|settings)$/.test(q) ? page(q) : null;
      if (page(x)) return page(x);
      const gx = norm(x.replace(/^(?:ה)?מדריך\s+(?:ה)?/, '')), c = ctx.cats.find(c => norm(c.label) === gx || norm(c.label).split(' ')[0] === gx && /מדריך/.test(x)); if (c) return { kind: 'action', act: { type: 'guide', catId: c.id, label: c.label }, answer: 'פתיחת המדריך ' + c.label, more: [] };
      const b = bookRef(x); if (b) return { kind: 'action', act: Object.assign(b, { label: b.ref }), answer: 'פתיחה באוצריא: ' + b.ref, more: [] };
      if (/^ספר\s+/.test(x)){ const n = x; return { kind: 'action', act: { type: 'open', bookId: n, loc: '', ref: n, label: n }, answer: 'פתיחה באוצריא: ' + n, more: [] }; }
      const card = x.replace(/^(?:ה)?כרטיס\s+(?:של\s+)?/, ''), h = byExact(card, 'any'); return h ? entryAnswer(h[0], h, 'any') : { kind: 'none', why: 'action', more: more(byNear(card, 'any')) };
    }
    const tidy = s => { let q = split(s); for (let i = 0; i < 2; i++) q = q.replace(POLITE, '').replace(TAIL, ''); return q.replace(/\s+(?:בתנך|בתורה|במקרא|בגמרא|בתלמוד)$/, ''); };

    async function askHe(raw, opts){
      const q = tidy(clean(raw)), a = await action(q); if (a) return a;
      const f = frame(q); if (f){
        const r = await solve(f); if (r) return r;
        if (f.strong && f.t === 'where' && /^(?:אפשר|כדאי|צריך)/.test(f.x)) return null;
        // משפט ארוך שמתחיל ב״מה״ או ב״מי״ ואינו שאלה שלנו (״מי כמכה באלם…״) — פסוק
        if (f.weak && !/\?/.test(raw) && f.x.split(' ').length >= 4) return { kind: 'pass', more: [] };
        return { kind: 'none', q: f.x, more: [], weak: !!f.weak && !/\?/.test(raw) };
      }
      const g = groupAnswer(q); if (g) return g;
      if (opts && opts.bare && q.split(' ').length < 5){ const r = await solve({ t: 'what', x: q, strong: true }); if (r) return r; }
      return { kind: 'pass', more: [] };
    }
    const good = r => r && r.kind !== 'none' && r.kind !== 'pass';
    async function askLatin(raw){
      const low = clean(raw).toLowerCase(), q = low.replace(POLITE, '').replace(TAIL, ''), a = await action(q); if (good(a)) return a;
      const fe = frameEn(q); if (fe){ const r = await solve(fe); if (r) return r; }
      // מקלדת הפוכה: ״ajk״, ״nv zv ajk״. גם ״shjk״ — שי״ן שנכתבה sh והשאר במקלדת
      const kb = [...new Set([keyboard(raw), keyboard(raw.toLowerCase().replace(/sh/g, 'a'))])];
      for (const k of kb){ const he = clean(k.replace(/['/]/g, ' ')), t = tidy(he); if (!/^[א-ת ]+$/.test(t)) continue; const ka = await action(t); if (good(ka)) return Object.assign(ka, { typed: t });
        const f = frame(t), x = f ? f.x : t; if (f && !f.strong && !byExact(x, f.t)) continue; if (f || byExact(x, 'any')){ const r = await solve(f || { t: 'what', x, weak: true }); if (good(r)) return Object.assign(r, { typed: t }); } }
      // עברית באותיות אנגליות: מילות השאלה מתורגמות, והשם נשאר ומזוהה לפי העיצורים
      const ws = q.split(' '); let i = 0; while (i < ws.length && HE_WORDS[ws[i]]) i++;
      if (i){ const he = ws.slice(0, i).map(w => HE_WORDS[w]).concat(ws.slice(i)).join(' '), ha = await action(he); if (good(ha)) return ha; const f = frame(he); if (f){ const r = await solve(f); if (r) return r; } }
      if (!fe && !i && ws.length <= 3){ const r = byLatin(q, 'any'), h = r && (r.hits || byExact(r.term, 'any')); if (h) return r.near && h[0].pen > 0 ? maybe(h.map(y => Object.assign({}, y, { pen: 0 }))) : entryAnswer(h[0], h, 'any', r.near); }
      return { kind: 'none', q, more: [] };
    }
    return {
      ask: async (text, opts) => { const raw = String(text || '').trim(); if (!raw) return { kind: 'pass', more: [] }; return (/[א-ת]/.test(raw) || !/[a-z]/i.test(raw) ? await askHe(raw, opts) : await askLatin(raw)) || { kind: 'none', more: [] }; },
      has: x => !!byExact(x, 'any') || !!groupAnswer(x)
    };
  }
  return { create, dist, norm, loose, EN };
});
