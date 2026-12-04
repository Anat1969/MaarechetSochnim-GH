# CLAUDE.md: המטה (MaarechetSochnim-GH)

- **תמיד בעברית**, בלי אייקונים. הכללים המלאים: https://github.com/Anat1969/Claude-GH (הסקיל anat-standards).
- **בעלות ולוגו:** ענת. ההנחה: כלי אישי לניהול העבודה עם Claude.
- **מה זה:** מנכ"ל ושבעה סוכנים, ושולחן הכרעות. כתובת חיה: https://maarechet-sochnim-gh.vercel.app
- **תשתית:** אתר סטטי בלי בנייה (index.html, style.css, data.js, app.js), כמו האפליקציה של Claude-GH. Vercel מ-main.
- **מקור אחד לסוכנים:** `data.js`. אחרי שינוי מריצים `node tools/agents.mjs`, שמפיק את `.claude/agents/*.md`.
- **ענן:** Supabase `ktqmwpbzcnzkhjskqisy`, טבלה `mt_items` (קידומת `mt_`). קריאה פתוחה, כתיבה רק דרך `mt_choose`, `mt_request`, `mt_note`, `mt_cancel`. בלי התחברות.
- **חי, לא עותק:** התיק נקרא מ-`aoa_apps`, והשינויים בכללים מ-GitHub של Claude-GH, בכל פתיחה. לא שומרים עותק שלהם כאן.
- **ההכרעות מחושבות** בדפדפן מהתיק החי (`decisions()` ב-app.js), והבחירה של ענת נשמרת לפי מפתח.
- **הסיור הלילי:** משימה מתוזמנת שמריצה את `tools/night.md`.
- **בדיקות לפני מסירה:** `node tests/shot.cjs` (צילומי מסך, גלישה ושגיאות) ו-`node tests/flow.cjs` (שמירה בענן ומכשיר שני).
- **מדרג הסמכויות ותקציב הקשב** מוגדרים ב-`data.js`, והם מחייבים כל סוכן.
- **עוד חסר (04.12.2026):** יצירות (3 מכל אחד מארבעת התוצרים), סרטון לכריכה, ושורת ניתוב ב-Claude-GH.
