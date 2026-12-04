// המטה: אפליקציה חיה.
// קריאה, בכל פתיחה: תיק האפליקציות (aoa_apps), פריטי המטה (mt_items) והשינויים האחרונים ב-Claude-GH.
// כתיבה: כל לחיצה נשמרת מיד בענן דרך פונקציה במסד (mt_choose, mt_request, mt_note). בלי התחברות.
{
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const SB = 'https://ktqmwpbzcnzkhjskqisy.supabase.co';
const SBK = 'sb_publishable_IkreG7naPa1h-d4kGp1gpA_sLU4tg5q';
const SBH = { apikey: SBK, Authorization: `Bearer ${SBK}`, 'Content-Type': 'application/json' };
const GH = 'https://api.github.com/repos/Anat1969/Claude-GH';
const REPO = 'https://github.com/Anat1969/MaarechetSochnim-GH';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const plain = (s) => String(s ?? '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
const ago = (d) => {
  const m = Math.round((Date.now() - new Date(d)) / 60000);
  if (m < 1) return 'עכשיו'; if (m < 60) return `לפני ${m} דק'`;
  const h = Math.round(m / 60); if (h < 24) return `לפני ${h} שע'`;
  const dd = Math.round(h / 24); return dd === 1 ? 'אתמול' : `לפני ${dd} ימים`;
};
const toast = (t) => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2600); };
const rpc = async (fn, body) => {
  const r = await fetch(`${SB}/rest/v1/rpc/${fn}`, { method: 'POST', headers: SBH, body: JSON.stringify(body) });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || 'השמירה נכשלה');
  return r.json().catch(() => null);
};
const ID = Object.fromEntries(IDENT.map((i) => [i.id, i]));
const AG = Object.fromEntries(AGENTS.map((a) => [a.id, a]));
const S = { apps: [], items: [], rules: [], filter: 'open', all: false, agent: 'ceo', reqId: null, reqAuto: true, at: null };

/* ---------- מילים: בסיס לזיהוי כפילויות ולבדיקת "כבר קיים" ---------- */
const STOP = new Set('של על עם את זה זו או גם כל לא מה איך כלי אימון ניהול מצגת אפליקציה אפליקציית מחקר חקירה משחק מרחב תוכנית תכנית קורס מגזין אשדוד עיר העיר עירונית עירוני גרסת חדש חדשה שלי לפי מתוך אחד אחת שלוש שני דרך בין כדי רוצה צריך צריכה שיהיה אני לי'.split(' '));
const norm = (t) => (t.length > 3 ? t.replace(/^[הובלמשכ]/, '') : t);
const toks = (s) => plain(s).replace(/[^֐-׿a-zA-Z0-9 ]/g, ' ').split(/\s+/).filter((t) => t.length >= 3 && !STOP.has(t) && !/^\d+$/.test(t)).map((t) => ({ raw: t, k: norm(t).toLowerCase() })).filter((t) => !STOP.has(t.k));

/* ---------- סיווג לחמש זהויות: הערכה, לא קביעה ---------- */
function identify(a) {
  const sc = {};
  for (const i of IDENT) {
    let n = 0;
    for (const d of a.domains) if (i.dom.includes(d)) n += 2;
    if (i.cat.includes(a.category)) n += 2;
    for (const w of i.words) if (a.name.includes(w)) n += 2; else if (a.text.includes(w)) n += 1;
    sc[i.id] = n;
  }
  if (a.owner === 'ashdod') sc.city += 4;
  const best = IDENT.map((i) => i.id).sort((x, y) => sc[y] - sc[x])[0];
  return sc[best] > 0 ? best : null;
}
function shape(r) {
  const a = { id: r.id, name: plain(r.name) || 'בלי שם', desc: plain(r.purpose || r.desc || r.description || ''), category: r.category || '', owner: r.owner || '',
    domains: Array.isArray(r.domains) ? r.domains : [], github: r.github || '', web: r.web || '', preview: r.preview || '', at: r.updated_at,
    kw: [...(Array.isArray(r.keywords) ? r.keywords : []), ...(Array.isArray(r.concepts) ? r.concepts : [])].join(' ') };
  a.repo = (a.github.split('github.com/')[1] || '').split('/')[1] || '';
  a.text = `${a.name} ${a.desc} ${a.kw}`;
  a.href = /^https?:/.test(a.web) ? a.web : /^https?:/.test(a.preview) ? a.preview : a.github || '';
  a.ident = identify(a);
  a.tn = toks(a.name); a.tk = new Set(toks(a.kw).map((t) => t.k)); a.td = new Set(toks(a.desc).map((t) => t.k));
  return a;
}

/* ---------- טעינה ---------- */
async function load() {
  const sel = 'id,updated_at,name:data->>name,desc:data->>desc,description:data->>description,purpose:data->>purpose,category:data->>category,owner:data->>owner,domains:data->domains,github:data->>githubUrl,web:data->>websiteUrl,preview:data->>previewUrl,keywords:data->keywords,concepts:data->concepts';
  const [apps, items] = await Promise.all([
    fetch(`${SB}/rest/v1/aoa_apps?select=${encodeURIComponent(sel)}&order=updated_at.desc`, { headers: SBH }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
    fetch(`${SB}/rest/v1/mt_items?select=*&order=id.desc&limit=400`, { headers: SBH }).then((r) => (r.ok ? r.json() : [])).catch(() => [])
  ]);
  S.apps = apps.map(shape); S.items = items; S.at = Date.now();
  $('#pulseT').textContent = S.apps.length ? `${S.apps.length} אפליקציות, נקרא עכשיו` : 'אין חיבור לענן';
  $('#pulse').classList.toggle('off', !S.apps.length);
  render();
  fetch(`${GH}/commits?per_page=7`).then((r) => (r.ok ? r.json() : [])).then((c) => { S.rules = Array.isArray(c) ? c : []; drawRules(); }).catch(() => {});
}
async function reloadItems() {
  S.items = await fetch(`${SB}/rest/v1/mt_items?select=*&order=id.desc&limit=400`, { headers: SBH }).then((r) => r.json()).catch(() => S.items);
  render();
}

/* ---------- ההכרעות: מחושבות מהתיק החי, והבחירה שלך נשמרת בענן לפי מפתח ---------- */
function decisions() {
  const out = [], seen = new Set();
  const add = (d) => { if (!seen.has(d.key)) { seen.add(d.key); out.push(d); } };
  add({ key: 'sys:claude-gh-route', agent: 'learner', title: 'לחבר את הסגל לכל שיחה חדשה', body: 'שורת ניתוב אחת ב-Claude-GH תפעיל את האוצר ואת שער הראיות בכל שיחה על אפליקציה, בלי שתבקשי.', apps: [], options: ['לחבר', 'עדיין לא'] });
  add({ key: 'sys:budget', agent: 'ceo', title: 'כמה הכרעות ביום להציג לך', body: `המנכ"ל מציג עכשיו עד ${BUDGET} ביום. השאר מחכות בתור ולא נעלמות.`, apps: [], options: ['3 ביום', '5 ביום', '8 ביום'] });
  for (const it of S.items) if (it.kind === 'decision' && Array.isArray(it.options) && it.options.length && it.key) add({ key: it.key, agent: it.agent || 'ceo', title: it.title, body: it.body || '', apps: [], options: it.options, stored: true });
  for (const a of S.apps) if (/^file:/i.test(a.preview) && !/^https?:/.test(a.web)) add({ key: `link:${a.id}`, agent: 'curator', title: `"${a.name}" נפתחת רק מהמחשב שלך`, body: 'הקישור ברשומה מוביל לקובץ מקומי, ולכן הוא לא נפתח מהנייד או אצל אחרים.', apps: [a], options: ['לפרוס לענן', 'לארכב', 'אחר כך'] });
  const byRepo = {};
  for (const a of S.apps) if (a.repo) (byRepo[a.repo.toLowerCase()] ||= []).push(a);
  const paired = new Set();
  for (const [repo, list] of Object.entries(byRepo)) if (list.length > 1) {
    list.forEach((a) => paired.add(a.id));
    add({ key: `dup:repo:${repo}`, agent: 'curator', title: `${list.length} רשומות בתיק, ריפו אחד`, body: `כולן מצביעות על אותו קוד (${list[0].repo}). ייתכן שזו אפליקציה אחת שנרשמה פעמיים.`, apps: list, options: ['לאחד לרשומה אחת', 'שתי אפליקציות שונות', 'אחר כך'] });
  }
  const fam = {};
  for (const a of S.apps) for (const t of new Set(a.tn.map((x) => x.k))) (fam[t] ||= { raw: a.tn.find((x) => x.k === t).raw, list: [] }).list.push(a);
  const fams = Object.entries(fam).filter(([, f]) => f.list.length >= 2 && f.list.length <= 5 && !f.list.every((a) => paired.has(a.id))).sort((x, y) => y[1].list.length - x[1].list.length);
  const used = new Set();
  for (const [k, f] of fams) {
    const sig = f.list.map((a) => a.id).sort().join();
    if (used.has(sig)) continue; used.add(sig);
    add({ key: `dup:name:${k}`, agent: 'curator', title: `${f.list.length} אפליקציות סביב "${f.raw}"`, body: 'שמות קרובים. אולי גרסאות של אותו רעיון, ואולי משפחה שכדאי לקשר.', apps: f.list, options: ['לאחד', 'לקשר ביניהן', 'נפרדות בכוונה'] });
  }
  for (const a of S.apps) if (!a.desc && !a.github && !/^https?:/.test(a.web)) add({ key: `empty:${a.id}`, agent: 'curator', title: `"${a.name}" רשומה בלי תיאור ובלי קוד`, body: 'שם בלבד. רעיון שמחכה, או רשומה שנשארה מאחור.', apps: [a], options: ['לבנות', 'רעיון לעתיד', 'להסיר מהתיק'] });
  const st = Object.fromEntries(S.items.filter((i) => i.kind === 'decision' && i.key).map((i) => [i.key, i]));
  for (const d of out) { const s = st[d.key]; d.choice = s && s.choice ? s.choice : null; d.when = s ? s.updated_at : null; d.result = s ? s.result : null; }
  return out;
}
const budget = (ds) => { const b = ds.find((d) => d.key === 'sys:budget'); const n = b && b.choice ? parseInt(b.choice, 10) : NaN; return n > 0 ? n : BUDGET; };

function drawDesk() {
  const ds = decisions(), open = ds.filter((d) => !d.choice), done = ds.filter((d) => d.choice).sort((a, b) => new Date(b.when) - new Date(a.when)), bud = budget(ds);
  $('#deskTitle').innerHTML = open.length ? `<span class="n">${Math.min(open.length, bud)}</span> הכרעות להיום` : 'השולחן נקי';
  $('#deskNote').innerHTML = `מחושב עכשיו מ-<b class="n">${S.apps.length}</b> אפליקציות בתיק. בתור כולו <b class="n">${open.length}</b>, ו-<b class="n">${done.length}</b> כבר הוכרעו. הזיהוי הוא הצעה של האוצר, לא קביעה.`;
  const nc = $('#navCnt'); nc.hidden = !open.length; nc.textContent = Math.min(open.length, bud);
  $$('.rail .chip').forEach((c) => c.setAttribute('aria-pressed', c.dataset.f === S.filter));
  const list = S.filter === 'open' ? (S.all ? open : open.slice(0, bud)) : done;
  $('#budget').textContent = S.filter === 'open' ? `תקציב הקשב: ${bud} ביום` : '';
  $('#cards').innerHTML = list.length ? list.map((d) => `
    <article class="card${d.choice ? ' decided' : ''}" data-k="${esc(d.key)}">
      <div class="who"><i class="num">${AG[d.agent] ? AG[d.agent].n : 0}</i>${esc((AG[d.agent] || AG.ceo).he)}</div>
      <h3>${esc(d.title)}</h3>
      <p>${esc(d.body)}</p>
      ${d.apps.length ? `<div class="apps">${d.apps.map((a) => `<${a.href ? `a href="${esc(a.href)}" target="_blank" rel="noopener"` : 'span'} class="app" style="--c:${a.ident ? ID[a.ident].c : 'var(--gray)'}">${esc(a.name)}</${a.href ? 'a' : 'span'}>`).join('')}</div>` : ''}
      ${d.result ? `<p class="res"><b>מה נעשה:</b> ${esc(d.result)}</p>` : ''}
      <div class="opts">${d.choice
        ? `<span class="picked">הכרעת: <b>${esc(d.choice)}</b> · ${ago(d.when)}</span><button class="chip" data-undo>לבטל</button>`
        : d.options.map((o, i) => `<button class="btn${i === 0 ? ' pri' : ''}" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>
    </article>`).join('') : `<p class="empty">${S.filter === 'open' ? 'אין הכרעות שמחכות. הסגל ממשיך לעבוד.' : 'עוד לא הוכרע דבר.'}</p>`;
  const rest = open.length - bud, m = $('#more');
  m.hidden = !(S.filter === 'open' && rest > 0);
  m.textContent = S.all ? 'להציג רק את תקציב היום' : `עוד ${rest} מחכות בתור`;
  const reqs = S.items.filter((i) => i.kind === 'request');
  const stHe = { open: 'מחכה למנכ"ל', working: 'בעבודה', done: 'נמסר', decided: 'הוכרע', dismissed: 'נדחה' };
  $('#reqs').innerHTML = reqs.length ? reqs.slice(0, 6).map((r) => `<div class="fi"><div><b>${esc(r.title)}</b><span class="src">${stHe[r.status] || r.status} · ${ago(r.created_at)}${r.identity && ID[r.identity] ? ` · ${ID[r.identity].he}` : ''}</span>${r.result ? `<span class="res">${esc(r.result)}</span>` : ''}</div>${r.status === 'open' ? `<button class="chip" data-cancel="${r.id}">לבטל</button>` : ''}</div>`).join('') : '<p class="empty">עוד לא נשלחה בקשה.</p>';
  const logs = S.items.filter((i) => i.kind === 'log');
  $('#logs').innerHTML = logs.length ? logs.slice(0, 6).map((l) => `<div class="fi"><div><b>${esc((AG[l.agent] || AG.ceo).he)}:</b> ${esc(l.title)}<span class="src">${ago(l.created_at)}</span></div></div>`).join('') : '<p class="empty">הסיור הלילי הראשון עוד לא רץ.</p>';
}

/* ---------- בקשה: האוצר בודק מיד מה כבר קיים ---------- */
function similar(text) {
  const q = [...new Set(toks(text).map((t) => t.k))];
  if (!q.length) return [];
  return S.apps.map((a) => {
    const nk = new Set(a.tn.map((t) => t.k)); let s = 0;
    for (const t of q) s += nk.has(t) ? 3 : a.tk.has(t) ? 2 : a.td.has(t) ? 1 : 0;
    return { a, s };
  }).filter((x) => x.s >= 2).sort((x, y) => y.s - x.s).slice(0, 4);
}
function guessId(text) { const a = shape({ id: 'q', name: text, domains: [] }); return a.ident; }
function verdictOf(text) {
  const sim = similar(text), top = sim[0] ? sim[0].s : 0;
  const v = top >= 5 ? { he: 'כבר קיים', cls: 'bad', why: 'יש בתיק אפליקציה קרובה מאוד. עדיף לשדרג אותה מאשר לבנות חדשה.' }
    : top >= 2 ? { he: 'לחבר', cls: 'warn', why: 'יש בתיק חלקים קרובים. כדאי לבנות מעליהם, או לקשר ביניהם.' }
    : { he: 'חדש', cls: 'good', why: 'האוצר לא מצא בתיק משהו קרוב. זו הערכה לפי מילים, ולא בדיקה של הקוד.' };
  return { ...v, sim };
}
function drawVerdict() {
  const text = $('#req').value.trim(), ok = text.length >= 3;
  $('#reqSend').disabled = $('#reqCopy').disabled = !ok;
  if (S.reqAuto) S.reqId = ok ? guessId(text) : null;
  $('#reqId').innerHTML = IDENT.map((i) => `<button class="chip" data-i="${i.id}" aria-pressed="${S.reqId === i.id}" style="--c:${i.c}"><i class="dot"></i>${i.he}</button>`).join('');
  const box = $('#verdict'); box.hidden = !ok; if (!ok) return;
  const v = verdictOf(text);
  box.innerHTML = `<div class="vh ${v.cls}"><span class="lbl">פסק האוצר</span><b>${v.he}</b></div><p>${v.why}</p>${v.sim.length ? `<div class="apps">${v.sim.map(({ a }) => `<${a.href ? `a href="${esc(a.href)}" target="_blank" rel="noopener"` : 'span'} class="app" style="--c:${a.ident ? ID[a.ident].c : 'var(--gray)'}">${esc(a.name)}</${a.href ? 'a' : 'span'}>`).join('')}</div>` : ''}`;
}
function brief(text) {
  const v = verdictOf(text), id = S.reqId && ID[S.reqId];
  return [`בקשה למטה: ${text}`,
    id ? `הזהות שהבקשה משרתת: ${id.he}.` : '',
    `פסק האוצר: ${v.he}. ${v.why}`,
    v.sim.length ? `אפליקציות קרובות בתיק: ${v.sim.map(({ a }) => a.name + (a.repo ? ` (${a.repo})` : '')).join(', ')}.` : '',
    `עבוד לפי הגדרות הסגל בריפו MaarechetSochnim-GH, בתיקייה .claude/agents: אסטרטג ואופוזיציה לפני אפיון, ביקורת עיוורת של המנהל האמנותי לפני מסירה.`,
    `מסירה: תיק ראיות מלא. קישור חי, צילום מסך במחשב ובנייד, פלט הבדיקות והחידוש שנוסף.`].filter(Boolean).join('\n');
}

/* ---------- מצפן הזהויות: האמנות של הכריכה ושל הדיוקן ---------- */
function counts() { const c = Object.fromEntries(IDENT.map((i) => [i.id, 0])); for (const a of S.apps) if (a.ident) c[a.ident]++; return c; }
function compass(el, full) {
  if (!el) return;
  const c = counts(), max = Math.max(1, ...Object.values(c)), R = 150, cx = 250, cy = 250;
  const pt = (i, r) => { const an = -Math.PI / 2 + (i * 2 * Math.PI) / 5; return [cx + Math.cos(an) * r, cy + Math.sin(an) * r]; };
  const rings = [0.25, 0.5, 0.75, 1].map((f) => `<polygon class="ring" points="${IDENT.map((_, i) => pt(i, R * f).join(',')).join(' ')}"/>`).join('');
  const val = IDENT.map((d, i) => pt(i, R * (0.18 + 0.82 * (c[d.id] / max))));
  const axes = IDENT.map((d, i) => { const [x, y] = pt(i, R), [lx, ly] = pt(i, R + 38), [vx, vy] = val[i];
    return `<line class="ax" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}"/><a href="#portrait"><circle class="v" cx="${vx}" cy="${vy}" r="7" fill="${d.c}"/><text x="${lx}" y="${ly - 4}" text-anchor="middle" class="tl">${d.he}</text><text x="${lx}" y="${ly + 16}" text-anchor="middle" class="tn" fill="${d.c}">${c[d.id]}</text></a>`; }).join('');
  const orbit = full ? `<g class="orbit">${AGENTS.slice(1).map((a, i) => { const an = (i * 2 * Math.PI) / 7; return `<circle cx="${cx + Math.cos(an) * 46}" cy="${cy + Math.sin(an) * 46}" r="4.5"/>`; }).join('')}</g>` : '';
  el.innerHTML = `<svg viewBox="0 0 500 500" role="img"><title>מצפן הזהויות</title>${rings}<polygon class="shape" points="${val.map((p) => p.join(',')).join(' ')}"/>${axes}${orbit}<circle cx="${cx}" cy="${cy}" r="11" class="core"/></svg>`;
}

/* ---------- הסגל ---------- */
function drawTeam() {
  const cx = 300, cy = 215, rx = 215, ry = 135;
  const seat = (i) => { const an = Math.PI / 2 + (i * 2 * Math.PI) / 7; return [cx + Math.cos(an) * rx, cy + Math.sin(an) * ry]; };
  const node = (a, x, y) => `<g class="seat${S.agent === a.id ? ' on' : ''}" data-a="${a.id}" tabindex="0" role="button" aria-label="${esc(a.he)}"><circle cx="${x}" cy="${y}" r="${a.id === 'ceo' ? 30 : 23}"/><text x="${x}" y="${y + 6}" text-anchor="middle" class="sn">${a.n}</text><text x="${x}" y="${y + (a.id === 'ceo' ? 52 : 44)}" text-anchor="middle" class="sl">${esc(a.he)}</text></g>`;
  const others = AGENTS.slice(1);
  $('#table').innerHTML = `<svg viewBox="0 0 600 410" role="img"><title>שולחן המטה</title>
    <ellipse cx="${cx}" cy="${cy}" rx="${rx - 46}" ry="${ry - 40}" class="tbl"/>
    ${others.map((a, i) => { const [x, y] = seat(i); return `<line class="flow${S.agent === a.id ? ' on' : ''}" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}"/>`; }).join('')}
    <line class="flow you" x1="${cx}" y1="${cy - 30}" x2="${cx}" y2="34"/>
    <g class="you"><rect x="${cx - 62}" y="6" width="124" height="30"/><text x="${cx}" y="27" text-anchor="middle">את: מכריעה</text></g>
    ${others.map((a, i) => node(a, ...seat(i))).join('')}${node(AGENTS[0], cx, cy)}</svg>`;
  const a = AG[S.agent], logs = S.items.filter((i) => i.kind === 'log' && i.agent === a.id).slice(0, 3);
  $('#agent').innerHTML = `<span class="lbl">כיסא ${a.n}</span><h2>${esc(a.he)}</h2><p class="role">${esc(a.role)}</p>
    <p class="ins"><mark>${esc(a.one)}</mark></p>
    <h3 class="sub">ההקשר שהוא מחזיק</h3><ul class="ul">${a.ctx.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
    <h3 class="sub">ההוכחה שהוא מוסר</h3><p>${esc(a.proof)}</p>
    <h3 class="sub">מה הוא לא עושה</h3><p>${esc(a.not)}</p>
    <h3 class="sub">כלים</h3><p>${esc(a.tools)}</p>
    <p class="src"><a href="${REPO}/blob/main/.claude/agents/${a.file}.md" target="_blank" rel="noopener">קובץ ההגדרה של הסוכן</a></p>
    ${logs.length ? `<h3 class="sub">מה עשה לאחרונה</h3><div class="feed">${logs.map((l) => `<div class="fi"><div>${esc(l.title)}<span class="src">${ago(l.created_at)}</span></div></div>`).join('')}</div>` : ''}`;
  $('#ladder').innerHTML = LADDER.map((l) => `<div style="border-inline-start:3px solid ${l.c}"><b>${l.he}</b><br>${l.what}</div>`).join('');
  $('#rhythm').innerHTML = RHYTHM.map((l) => `<div><b>${l.he}:</b> ${l.what}</div>`).join('');
}

/* ---------- הדיוקן ---------- */
function drawPortrait() {
  const c = counts(), total = S.apps.length, un = S.apps.filter((a) => !a.ident).length, max = Math.max(1, ...Object.values(c));
  const sorted = [...IDENT].sort((x, y) => c[y.id] - c[x.id]);
  if (total) {
    $('#porTitle').innerHTML = `רוב התיק: <span style="color:${sorted[0].c}">${sorted[0].he}</span>. הכי מעט: <span style="color:${sorted[4].c}">${sorted[4].he}</span>`;
    $('#porNote').innerHTML = `הסיווג מחושב מ-<b class="n">${total}</b> אפליקציות, והוא הערכה. <b class="n">${un}</b> לא סווגו. את החזון, המטרה והיוזמה הבאה את כותבת, בלחיצה על השורה.`;
  }
  compass($('#art2'), false);
  const notes = Object.fromEntries(S.items.filter((i) => i.kind === 'note').map((i) => [i.key, i.body || '']));
  const reqs = S.items.filter((i) => i.kind === 'request' && (i.status === 'open' || i.status === 'working'));
  const F = [['vision', 'חלום וחזון'], ['goal', 'מטרה'], ['next', 'היוזמה הבאה']];
  $('#idrows').innerHTML = IDENT.map((d) => {
    const mine = S.apps.filter((a) => a.ident === d.id), n = reqs.filter((r) => r.identity === d.id).length;
    return `<article class="idrow" style="--c:${d.c}">
      <div class="idh"><h3>${d.he}</h3><span class="big n">${c[d.id]}</span><span class="src">אפליקציות</span><div class="bar2"><i style="width:${(c[d.id] / max) * 100}%"></i></div></div>
      <div class="idf">${F.map(([k, he]) => `<label><span class="lbl">${he}</span><div class="ed" contenteditable="true" data-note="note:${d.id}:${k}" data-ph="לכתוב כאן" role="textbox" aria-label="${he}, ${d.he}">${esc(notes[`note:${d.id}:${k}`] || '')}</div></label>`).join('')}</div>
      <div class="idc2"><span class="lbl">יכולות: מה שכבר בנית</span><div class="apps">${mine.slice(0, 4).map((a) => `<${a.href ? `a href="${esc(a.href)}" target="_blank" rel="noopener"` : 'span'} class="app">${esc(a.name)}</${a.href ? 'a' : 'span'}>`).join('') || '<span class="src">עוד אין</span>'}</div>
      <span class="lbl">משימות פתוחות במטה: <b class="n">${n}</b></span></div>
    </article>`;
  }).join('');
}
function drawRules() {
  $('#rules').innerHTML = S.rules.length ? S.rules.map((c) => `<div class="fi"><div><a href="${esc(c.html_url)}" target="_blank" rel="noopener">${esc(c.commit.message.split('\n')[0])}</a><span class="src">${ago(c.commit.author.date)}</span></div></div>`).join('') : '<p class="empty">השינויים ייקראו מ-GitHub בפתיחה הבאה.</p>';
}

/* ---------- פתיחה, מקורות ---------- */
function drawOpen() {
  const ds = decisions(), open = ds.filter((d) => !d.choice).length, reqs = S.items.filter((i) => i.kind === 'request' && i.status !== 'done').length;
  $('#steps').innerHTML = [[S.apps.length, 'אפליקציות בתיק', 'האוצר קורא את כולן בכל פתיחה', '#portrait'], [open, 'הכרעות מחכות', `מוצגות עד ${budget(ds)} ביום`, '#desk'], [reqs, 'בקשות פתוחות אצל המנכ"ל', 'כל בקשה היא משפט אחד', '#desk']]
    .map(([n, he, sub, h]) => `<a class="step" href="${h}"><span class="big n">${n}</span><b>${he}</b><span class="src">${sub}</span></a>`).join('');
  $('#pmap').innerHTML = [['#cover', 'כריכה', 'רגש', 'מצפן הזהויות שלך'], ['#desk', 'השולחן', 'שכל', 'הכרעות בלחיצה ומשפט למנכ"ל'], ['#team', 'הסגל', 'שכל', 'שמונה כיסאות, הקשר והוכחה'], ['#portrait', 'הדיוקן', 'רוח', 'חמש זהויות, חזון ויכולות'], ['#sources', 'מקרא ומקורות', 'אמון', 'מה עובדה ומה הערכה']]
    .map(([h, he, pw, what]) => `<a href="${h}"><span class="pw">${pw}</span><b>${he}</b><br><span class="src">${what}</span></a>`).join('');
}
function drawSources() {
  const lv = { 'עובדה': 'var(--good)', 'פרשנות': 'var(--warn)', 'השערה': 'var(--bad)' };
  $('#srcs').innerHTML = SOURCES.map((s) => `<a class="srcc" href="${esc(s.href)}" ${s.href[0] === '#' ? '' : 'target="_blank" rel="noopener"'}><span class="lv" style="--c:${lv[s.level]}">${s.level}</span><b>${s.he}</b><span>${s.what}</span></a>`).join('');
  $('#legend').innerHTML = IDENT.map((d) => `<div><i class="dot" style="--c:${d.c}"></i>${d.he}</div>`).join('') + Object.entries(lv).map(([k, c]) => `<div><i class="sq" style="--c:${c}"></i>${k}</div>`).join('') + '<div><i class="num">2</i>מספר הכיסא של הסוכן שהציע</div>';
}

function render() { drawOpen(); drawDesk(); drawVerdict(); drawTeam(); drawPortrait(); drawSources(); compass($('#art'), true); }

/* ---------- ניווט ---------- */
const VIEWS = ['cover', 'open', 'desk', 'team', 'portrait', 'sources'];
function route() {
  const h = (location.hash || '#cover').slice(1).replace(/^\//, ''), v = VIEWS.includes(h) ? h : 'cover';
  $$('section.view').forEach((s) => s.classList.toggle('on', s.id === `v-${v}`));
  $$('.nav a').forEach((a) => (a.getAttribute('href') === `#${v}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  scrollTo(0, 0);
}
addEventListener('hashchange', route);

/* ---------- אירועים ---------- */
document.addEventListener('click', async (e) => {
  const t = e.target.closest('button,[data-a]'); if (!t) return;
  const card = t.closest('.card');
  try {
    if (card && (t.dataset.o || 'undo' in t.dataset)) {
      const d = decisions().find((x) => x.key === card.dataset.k), choice = t.dataset.o || null;
      t.disabled = true;
      await rpc('mt_choose', { p_key: d.key, p_choice: choice, p_title: d.title, p_agent: d.agent });
      toast(choice ? `נשמר בענן: ${choice}` : 'ההכרעה בוטלה'); await reloadItems();
    } else if (t.dataset.f) { S.filter = t.dataset.f; S.all = false; drawDesk(); }
    else if (t.id === 'more') { S.all = !S.all; drawDesk(); }
    else if (t.dataset.i) { S.reqId = S.reqId === t.dataset.i ? null : t.dataset.i; S.reqAuto = false; drawVerdict(); }
    else if (t.id === 'reqSend') {
      const text = $('#req').value.trim(); t.disabled = true;
      await rpc('mt_request', { p_text: text, p_identity: S.reqId, p_body: brief(text) });
      $('#req').value = ''; S.reqAuto = true; toast('נשלח למנכ"ל, ונשמר בענן'); await reloadItems();
    } else if (t.id === 'reqCopy') { await navigator.clipboard.writeText(brief($('#req').value.trim())); toast('התדריך הועתק'); }
    else if (t.dataset.cancel) { await rpc('mt_cancel', { p_id: Number(t.dataset.cancel) }); toast('הבקשה בוטלה'); await reloadItems(); }
    else if (t.dataset.a) { S.agent = t.dataset.a; drawTeam(); }
  } catch (err) { toast(err.message || 'השמירה נכשלה'); t.disabled = false; }
});
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.a) { e.preventDefault(); S.agent = e.target.dataset.a; drawTeam(); } });
$('#req').addEventListener('input', () => { clearTimeout(drawVerdict.t); drawVerdict.t = setTimeout(drawVerdict, 180); });
document.addEventListener('focusout', async (e) => {
  const el = e.target; if (!el.dataset || !el.dataset.note) return;
  const text = el.textContent.trim(), old = (S.items.find((i) => i.key === el.dataset.note) || {}).body || '';
  if (text === old) return;
  try { await rpc('mt_note', { p_key: el.dataset.note, p_text: text }); toast('נשמר בענן'); S.items = await fetch(`${SB}/rest/v1/mt_items?select=*&order=id.desc&limit=400`, { headers: SBH }).then((r) => r.json()); }
  catch (err) { toast(err.message); }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.at && Date.now() - S.at > 120000) load(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
route(); render(); load();
}
