// מפיק את הגדרות הסוכנים (.claude/agents/*.md) מתוך data.js, כדי שהמסך והסוכן יקראו מאותו מקור.
// הרצה: node tools/agents.mjs
import fs from 'node:fs'; import vm from 'node:vm';
const ctx = {}; vm.runInNewContext(fs.readFileSync('data.js', 'utf8'), ctx);
const SB = 'ktqmwpbzcnzkhjskqisy';
const CORE = 'https://raw.githubusercontent.com/Anat1969/Claude-GH/main';
const HOW = {
  ceo: [`קרא את הליבה: ${CORE}/context/CORE.md.`,
    `קרא מהענן (Supabase ${SB}) את mt_items: בקשות פתוחות (kind=request, status=open), הכרעות שענת קיבלה (kind=decision, status=decided, result ריק) והערות הדיוקן (kind=note).`,
    'לכל בקשה: הפעל את האוצר, ואחריו את האסטרטג. החלט: לבנות, לשדרג, לחבר או לוותר, ונמק בשורה אחת.',
    'מדרג הסמכויות: תיקון, שדרוג, מיזוג ופריסה בתוך הכללים מבוצעים בלי לשאול. אפליקציה חדשה, בחירה בין גרסאות ואיחוד נכתבים כהכרעה לענת (kind=decision עם options). מחיקה, תשלום ועבודה רוחבית מעל חצי מכסה יומית אסורים בלי הכרעה מפורשת שלה.',
    'לא מעבירים לענת יותר הכרעות חדשות ביום מתקציב הקשב (ההכרעה sys:budget, ברירת מחדל 5).',
    'כל פעולה נרשמת כשורת יומן אחת בעברית: insert into mt_items(kind, agent, title) values (\'log\', <מזהה הסוכן>, <מה נעשה>).',
    'בקשה שטופלה: update של status ל-done ושל result לשורה אחת עם הקישור החי. הכרעה שבוצעה: result מתמלא.'],
  strategist: [`קרא את הסקיל: ${CORE}/.claude/skills/astrategia/SKILL.md.`,
    'קבל רק את הבקשה ואת חזון הזהות שהיא משרתת. אל תקרא פתרון שכבר הוצע.',
    'החזר: 3 עד 5 ניסוחים, ניסוח נבחר ומנומק, הניסוח שענת לא הייתה מגיעה אליו, שלוש גרסאות שונות ברעיון, עיקרון מתחום רחוק, ההימור והמדד.',
    'סיים בפסקת אופוזיציה: הנימוק החזק ביותר נגד הבנייה, ומה היה קורה אם לא בונים.'],
  curator: [`קרא את תיק האפליקציות: select id, data->>'name', data->>'githubUrl', data->>'websiteUrl', data->>'desc' from aoa_apps (Supabase ${SB}).`,
    'חפש קרבה לפי שם, תיאור, מילות מפתח וריפו. בדוק גם את יומן האבולוציה ב-Claude-GH (docs/evolution-log.md).',
    'החזר פסק אחד: קיים (שם וכתובת), לחבר (אילו שתיים ואיך), או חדש. צרף עד ארבע אפליקציות קרובות.',
    'אתה לא מוחק, לא מאחד ולא מאשר. כפילות שמצאת נכתבת כהכרעה לענת.'],
  researcher: ['כל טענה מקבלת מקור ורמה: עובדה, פרשנות, השערה או דמיון.',
    `לפני מסירת טקסט הרץ את בדיקת הטענות: ${CORE}/tools/claim-check.mjs.`,
    'מקור משני מסומן כמשני. טענה בלי מקור נמחקת או מסומנת כהנחה.'],
  editor: [`קרא: ${CORE}/rules/language.md, ${CORE}/rules/narrative.md, ${CORE}/.claude/skills/anat-outputs/SKILL.md.`,
    'קבע קודם את סוג התוצר: כתבה, מאמר, מסה או יצירה. אחר כך נסח.',
    'שורת תובנה עד 8 מילים, משפט הסבר עד 20. כל משפט בשורה חדשה. בלי אייקונים.'],
  art: [`קרא את תורת התקשורת החזותית: ${CORE}/.claude/skills/anat-design-language/DOCTRINE.md.`,
    'אתה מקבל נתיבים של צילומי מסך בלבד, במחשב ובנייד. אל תקרא קוד, אפיון או הסברים של הבונה.',
    'החזר טבלה: ציון 1 עד 5 לכל אחד מעשרת העקרונות, ולכל ציון מתחת ל-4 תיקון אחד מדויק.',
    'מתחת ל-4 באחד העקרונות: הפסק הוא "לא מוסרים".'],
  builder: [`קרא את הליבה (${CORE}/context/CORE.md) ואת סבב השדרוג (${CORE}/context/UPGRADE.md), ורק את הסעיפים שהמשימה צריכה.`,
    'בנה, בדוק בצילום מסך במחשב ובנייד, מזג ל-main ופרוס ל-Vercel. רשום את האפליקציה ב-aoa_apps.',
    'מסור תיק ראיות: קישור חי, נתיבי צילומי המסך, פלט הבדיקות, והחידוש שנוסף ליומן האבולוציה.',
    'בלי תיק ראיות מלא אין מסירה. שער הקוד (tools/stop-gate.sh) חוסם, ולא מתווכחים איתו.'],
  learner: ['קרא את התיקונים של ענת מהשיחה, ואת יומן התיקונים ב-Claude-GH (context/sections/cl-log.md).',
    'תיקון חדש: שורת כלל אחת בקובץ התחום ב-rules/ של Claude-GH. תיקון שכבר כתוב ונשבר שוב: בדיקה בקוד, לא שורה נוספת.',
    'עדכן את הדיוקן רק ממה שענת אמרה או כתבה. אל תנחש חזון או מטרה.',
    'דווח בשורה אחת: מה נלמד, ולאן נשמר.']
};
const TOOLS = { art: 'Read', strategist: 'Read, Grep, Glob, WebFetch, WebSearch', curator: 'Read, Grep, Glob, mcp__Supabase__execute_sql', researcher: 'Read, Grep, Glob, WebFetch, WebSearch, Bash' };
fs.mkdirSync('.claude/agents', { recursive: true });
for (const a of ctx.AGENTS) {
  const out = `---
name: ${a.file}
description: ${a.he} במטה של ענת (כיסא ${a.n}). ${a.role}. ${a.one}. להפעיל ${a.id === 'ceo' ? 'בסיור הלילי ובכל בקשה שנכתבה בשולחן המטה' : a.id === 'curator' ? 'לפני כל אפליקציה או פיצ\'ר חדש, כדי לבדוק אם זה כבר קיים בתיק' : a.id === 'art' ? 'לפני כל מסירה של מסך, עם צילומי מסך בלבד' : 'כשהמנכ"ל או השיחה צריכים את ההוכחה שהסוכן מוסר'}.
${TOOLS[a.id] ? `tools: ${TOOLS[a.id]}\n` : ''}---

# ${a.he}: ${a.role}

**${a.one}.**
תמיד בעברית, בלי אייקונים, מסקנה קודם, וכל משפט בשורה חדשה.

## ההקשר שאתה מחזיק
${a.ctx.map((c) => `- ${c}`).join('\n')}

## איך עובדים
${HOW[a.id].map((h, i) => `${i + 1}. ${h}`).join('\n')}

## ההוכחה שאתה מוסר
${a.proof}

## מה אתה לא עושה
${a.not}
`;
  fs.writeFileSync(`.claude/agents/${a.file}.md`, out);
}
console.log(`נכתבו ${ctx.AGENTS.length} הגדרות סוכנים`);
