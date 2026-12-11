/* My Planner: plain JavaScript, no build step. Data lives in your browser (localStorage). */
const $ = s => document.querySelector(s);
const pad = n => String(n).padStart(2, '0');
const fmt = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (ds, n) => { const d = parse(ds); d.setDate(d.getDate() + n); return fmt(d); };
const diff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const today = () => fmt(new Date());
const uid = () => Math.random().toString(36).slice(2, 9);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nice = ds => parse(ds).toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const CATS = { birthday: ['🎂 Birthday', '#e0559c'], travel: ['✈️ Travel', '#0ea5a5'], bills: ['💳 Bills', '#8b5cf6'], work: ['💼 Work', '#3b6ef5'], health: ['🩺 Health', '#ef7a3c'], other: ['📌 Other', '#6b7280'] };
const cat = e => CATS[e.cat] || CATS.other;

const BLANK = () => ({ events: [], habits: [], done: {}, books: [], reads: {}, words: [], quotes: [], boardNotes: [], boardConnections: [] });
let S = BLANK(), tab = 'dash', sel = today(), view = new Date(), wk = 0, hist = [];
view.setDate(1);
const cfg = () => { try { return JSON.parse(localStorage.getItem('planner.cfg') || '{}'); } catch (e) { return {}; } };
const save = () => { S.ts = Date.now(); try { localStorage.setItem('planner.v1', JSON.stringify(S)); } catch (e) { } push(); };

/* ---------- date logic ---------- */
function occurs(e, ds) {
  if (ds < e.date) return false;
  const r = e.repeat || 'none';
  if (r === 'none') return ds <= (e.end || e.date);
  const a = parse(e.date), b = parse(ds);
  if (r === 'yearly') return a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  if (r === 'monthly') return a.getDate() === b.getDate();
  if (r === 'weekly') return diff(e.date, ds) % 7 === 0;
  return false;
}
const isStart = (e, ds) => (e.repeat && e.repeat !== 'none') ? occurs(e, ds) : ds === e.date;
const eventsOn = ds => S.events.filter(e => occurs(e, ds)).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
function hstat(ds) {
  const act = S.habits.filter(h => h.start <= ds);
  if (!act.length) return '';
  const n = act.filter(h => hdone(h, ds)).length;
  if (n === act.length) return 'full';
  if (n > 0) return 'part';
  return ds < today() ? 'miss' : 'pend';
}
function alerts() {
  const out = [], t = today();
  S.events.forEach(e => {
    const r = Number(e.remind);
    if (!(r >= 0)) return;
    for (let k = 0; k <= r; k++) { const d = addDays(t, k); if (isStart(e, d)) { out.push({ e, k, d }); break; } }
  });
  return out.sort((a, b) => a.k - b.k);
}
const when = k => k === 0 ? 'today' : k === 1 ? 'tomorrow' : 'in ' + k + ' days';

/* ---------- rendering ---------- */
function render() {
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  document.querySelectorAll('.sec').forEach(s => { const active = s.id === 'v-' + tab; s.classList.toggle('on', active); s.hidden = !active; });
  $('#banner').innerHTML = alerts().map(a => `<div class="alert">⏰ <b>${esc(a.e.title)}</b> is ${when(a.k)}${a.e.time ? ' at ' + esc(a.e.time) : ''}</div>`).join('');
  if (tab === 'cal') rCal();
  if (tab === 'daily') rDaily();
  if (tab === 'up') rUp();
  if (tab === 'week') rWeek();
  if (tab === 'books') { rBooks(); window.KairosReadingRoom?.renderLibrary(); }
  if (tab === 'words') rWords();
  if (tab === 'quotes') rQuotes();
  if (tab === 'dash') rDash();
  if (tab === 'board') window.KairosNoticeBoard?.render();
}
function evRows(ds) {
  const list = eventsOn(ds);
  if (!list.length) return '<div class="mute">Nothing planned.</div>';
  return list.map(e => {
    const start = isStart(e, ds), n = e.end && e.repeat === 'none' ? diff(e.date, e.end) + 1 : 1, i = diff(e.date, ds);
    const plan = (e.plan || '').split('\n').map(s => s.trim()).filter(Boolean);
    const dayPlan = n > 1 ? `<div style="margin:6px 0"><span class="tag" style="background:${cat(e)[1]}">Day ${i + 1} of ${n}</span> ${esc(plan[i] || 'Free day')}</div>` : '';
    const items = start ? (e.items || []).map((it, k) => `<label class="row"><input type="checkbox" data-a="item" data-e="${e.id}" data-i="${k}" ${it.d ? 'checked' : ''}><span class="grow ${it.d ? 'done' : ''}">${esc(it.t)}</span></label>`).join('') : '';
    return `<div class="card" style="margin:8px 0;border-left:4px solid ${cat(e)[1]}"><div class="bar" style="margin:0"><div><b>${esc(e.title)}</b> ${e.repeat && e.repeat !== 'none' ? '<span class="mute">(' + e.repeat + ')</span>' : ''}<div class="mute">${cat(e)[0]} · ${e.time ? esc(e.time) : 'All day'}</div></div><button class="g" data-a="edit" data-e="${e.id}">Edit</button></div>${dayPlan}${items}</div>`;
  }).join('');
}
function habRows(ds) {
  const act = S.habits.filter(h => h.start <= ds);
  if (!act.length) return '<div class="mute">No daily tasks yet. Add some in the Daily tab.</div>';
  const fut = ds > today();
  return act.map(h => { const dn = hdone(h, ds), auto = !!h.auto; return `<label class="row"><input type="checkbox" data-a="hab" data-h="${h.id}" data-d="${ds}" ${dn ? 'checked' : ''} ${fut || auto ? 'disabled' : ''}><span class="grow ${dn ? 'done' : ''}">${esc(h.t)}${auto ? ' <span class="mute">(' + (h.auto === 'read' ? 'ticks when you log pages' : 'ticks when you add a word') + ')</span>' : ''}</span></label>`; }).join('');
}
function rCal() {
  const selected=parse(sel),monday=new Date(selected);
  monday.setDate(selected.getDate()-(selected.getDay()===0?6:selected.getDay()-1));
  const sunday=new Date(monday);sunday.setDate(monday.getDate()+6);
  const fmt=d=>d.toLocaleDateString('en',{day:'numeric',month:'short'});
  const range=fmt(monday)+' — '+fmt(sunday)+' '+sunday.getFullYear();
  let days='';
  for(let i=0;i<7;i++){
    const d=new Date(monday);d.setDate(monday.getDate()+i);
    const ds=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
    const ev=eventsOn(ds),isToday=ds===today(),isSelected=ds===sel;
    days+=`<button class="calendar-date-tab ${isToday?'is-today':''} ${isSelected?'is-selected':''}" data-a="sel" data-d="${ds}">
      <span>${d.toLocaleDateString('en',{weekday:'short'})}</span><b>${d.getDate()}</b><i>${ev.length?ev.length+' planned': '—'}</i>
    </button>`;
  }
  const ev=eventsOn(sel);
  $('#v-cal').innerHTML=`
    <section class="calendar-planner">
      <header class="calendar-planner-head">
        <div><span class="calendar-overline">PLANNER / WEEKLY</span><h2>${range}</h2><p>Make space for what matters.</p></div>
        <div class="calendar-planner-actions"><button data-a="now" class="calendar-today">Today</button><button data-a="prev" aria-label="Previous week">‹</button><button data-a="next" aria-label="Next week">›</button></div>
      </header>
      <nav class="calendar-date-rail">${days}</nav>
      <div class="calendar-day-agenda">
        <div class="calendar-agenda-title"><div><span class="calendar-overline">YOUR DAY</span><h3>${nice(sel)}</h3><p>${ev.length?ev.length+' scheduled '+(ev.length===1?'item':'items'):'A little room to plan your day'}</p></div><button class="calendar-add" data-a="new" data-d="${sel}">＋ Add event</button></div>
        <div class="calendar-agenda-items">${evRows(sel)}</div>
        <div class="calendar-habits-block"><div class="calendar-overline">DAILY RHYTHM</div><h4>Daily tasks</h4>${habRows(sel)}</div>
        ${dayExtras(sel)}
      </div>
    </section>`;
}
function rDaily() {
  const t=today();let full=0,miss=0,strip='';
  for(let i=13;i>=0;i--){
    const d=addDays(t,-i),st=hstat(d);
    if(st==='full')full++;if(st==='miss')miss++;
    strip+=`<div class="habit-streak-day"><i class="hb ${st}"></i><span>${parse(d).getDate()}</span></div>`;
  }
  const total=S.habits.length,done=(habRows(t).match(/checked/g)||[]).length;
  const pct=total?Math.min(100,Math.round(done/total*100)):0;
  $('#v-daily').innerHTML=`
    <section class="routine-hero">
      <div class="routine-hero-copy"><span class="routine-overline">YOUR DAILY RHYTHM</span><h2>Make today count.</h2><p>${nice(t)} <span>·</span> Progress is built one small promise at a time.</p></div>
      <div class="routine-progress"><div class="routine-progress-label"><strong>${pct}%</strong><span>of today's habits complete</span></div><div class="routine-progress-track"><i style="width:${pct}%"></i></div><small>${done} of ${total} habits completed</small></div>
    </section>
    <section class="routine-checklist">
      <header class="routine-section-head"><div><span class="routine-overline">THE IMPORTANT THINGS</span><h3>Today's checklist</h3><p>Check things off as you go. Keep it simple.</p></div><span class="routine-date">${parse(t).toLocaleDateString('en',{weekday:'short',day:'numeric',month:'short'})}</span></header>
      <div class="routine-task-list">${habRows(t)}</div>
      ${total===0?'<p class="routine-empty">Start with one small habit. You can build the rest over time.</p>':''}
    </section>
    <section class="routine-streak">
      <header class="routine-section-head"><div><span class="routine-overline">CONSISTENCY OVER PERFECTION</span><h3>Your last 14 days</h3><p>A quiet view of the effort you've put in.</p></div><div class="routine-streak-stats"><b>${full}</b><span>complete days</span><b>${miss}</b><span>missed days</span></div></header>
      <div class="habit-streak-strip">${strip}</div><div class="routine-streak-legend"><span><i class="streak-complete"></i>Complete</span><span><i class="streak-partial"></i>In progress</span><span><i class="streak-empty"></i>No activity</span></div>
    </section>
    <section class="routine-manage">
      <header class="routine-section-head"><div><span class="routine-overline">DESIGN YOUR ROUTINE</span><h3>Your habits</h3><p>Add or remove the small actions you want to repeat.</p></div></header>
      <div class="routine-add-row"><input id="newhab" placeholder="e.g. Read for 20 minutes"><button data-a="addhab">＋ Add habit</button></div>
      <div class="routine-suggestions"><button data-a="addauto" data-k="read">＋ Reading</button><button data-a="addauto" data-k="vocab">＋ Vocabulary</button></div>
      <div class="routine-habit-list">${S.habits.map(h=>'<div class="routine-habit-item"><span>'+esc(h.t)+'</span><button class="g" data-a="delhab" data-h="'+h.id+'">Remove</button></div>').join('')}</div>
    </section>`;
}

function rUp() {
  const t = today(), out = [];
  for (let i = 0; i < 366; i++) { const d = addDays(t, i); eventsOn(d).forEach(e => { if (isStart(e, d)) out.push({ e, d, i }); }); }
  $('#v-up').innerHTML = `<div class="card"><div class="bar"><b>Next 12 months</b><button class="p" data-a="new" data-d="${t}">+ Add event</button></div>` +
    (out.slice(0, 60).map(o => `<div class="row"><div class="grow"><b>${esc(o.e.title)}</b><div class="mute">${cat(o.e)[0]} · ${nice(o.d)}${o.e.end && o.e.repeat === 'none' ? ' → ' + nice(o.e.end) : ''}</div></div><span class="tag" style="background:${cat(o.e)[1]}">${o.i === 0 ? 'today' : 'in ' + o.i + 'd'}</span><button class="g" data-a="edit" data-e="${o.e.id}">Edit</button></div>`).join('') || '<div class="mute">No events yet. Add a birthday or trip to begin.</div>') + '</div>';
}

/* ---------- weekly review ---------- */
let reviewText = '';
function weekData() {
  const mon = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7 + wk * 7); return fmt(d); })();
  const days = [...Array(7)].map((_, i) => addDays(mon, i)), t = today();
  let poss = 0, don = 0;
  const per = S.habits.map(h => {
    let p = 0, d = 0;
    days.forEach(x => { if (h.start <= x && x <= t) { p++; if (hdone(h, x)) d++; } });
    poss += p; don += d; return { h, p, d };
  }).filter(x => x.p);
  const evs = []; days.forEach(x => eventsOn(x).forEach(e => { if (isStart(e, x)) evs.push({ e, x }); }));
  const next = []; for (let i = 7; i < 14; i++) { const x = addDays(mon, i); eventsOn(x).forEach(e => { if (isStart(e, x)) next.push({ e, x }); }); }
  return { mon, days, per, poss, don, evs, next, pct: poss ? Math.round(don / poss * 100) : 0, missed: days.filter(x => hstat(x) === 'miss') };
}
function rWeek() {
  const w = weekData();
  const strip = w.days.map(d => `<div style="text-align:center"><i class="hb ${hstat(d)}" style="display:block;width:28px;height:28px;border-radius:8px;margin:auto"></i><div class="mute" style="font-size:11px">${parse(d).toLocaleDateString('en', { weekday: 'short' })}</div></div>`).join('');
  $('#v-week').innerHTML = `<div class="card"><div class="bar"><button data-a="wprev">‹</button><b>${nice(w.days[0])} – ${nice(w.days[6])}</b><button data-a="wnext">›</button></div>
  <div style="display:flex;justify-content:space-between;margin:10px 0">${strip}</div>
  <div class="stat"><div><b>${w.pct}%</b><span class="mute">tasks done</span></div><div><b>${w.missed.length}</b><span class="mute">days missed</span></div><div><b>${w.evs.length}</b><span class="mute">events</span></div></div></div>
  <div class="card"><b>By daily task</b>${w.per.map(x => `<div class="row"><span class="grow">${esc(x.h.t)}</span><span class="mute">${x.d}/${x.p} days</span></div>`).join('') || '<div class="mute">No daily tasks tracked yet.</div>'}</div>
  <div class="card"><b>This week’s events</b>${w.evs.map(o => `<div class="row"><span class="grow">${esc(o.e.title)}<div class="mute">${nice(o.x)}${o.e.items && o.e.items.length ? ' · checklist ' + o.e.items.filter(i => i.d).length + '/' + o.e.items.length : ''}</div></span></div>`).join('') || '<div class="mute">No events.</div>'}</div>
  <div class="card"><b>Coming next week</b>${w.next.map(o => `<div class="row"><span class="grow">${esc(o.e.title)}<div class="mute">${nice(o.x)}</div></span></div>`).join('') || '<div class="mute">Nothing planned yet.</div>'}</div>
  <div class="card"><div class="bar"><b>Friendly review</b><button class="p" data-a="reflect">Ask my friend</button></div><div id="reflect" style="white-space:pre-wrap">${esc(reviewText) || '<span class="mute">Get a short, honest look back at your week and a plan for the next one (needs your OpenAI key in Settings).</span>'}</div></div>`;
}
async function reflect() {
  const w = weekData(), box = $('#reflect');
  box.textContent = 'Thinking…';
  const sum = `Week ${w.days[0]} to ${w.days[6]}. Daily tasks done: ${w.pct}%. Missed days: ${w.missed.length}. ` +
    `Per task: ${w.per.map(x => x.h.t + ' ' + x.d + '/' + x.p).join('; ') || 'none'}. Events: ${w.evs.map(o => o.e.title).join('; ') || 'none'}. Next week: ${w.next.map(o => o.e.title + ' on ' + o.x).join('; ') || 'nothing yet'}.`;
  try {
    reviewText = await gpt('You are a warm, honest friend reviewing the user’s week. In under 130 words: one thing that went well, one thing to improve, and 3 concrete suggestions for next week. Plain text, no markdown.', sum, false);
    box.textContent = reviewText;
  } catch (e) { box.textContent = errText(e); }
}

/* ---------- event form ---------- */
function openForm(id, date) {
  const e = S.events.find(x => x.id === id) || { title: '', cat: 'other', date: date || today(), end: '', time: '', repeat: 'none', remind: 1, items: [], plan: '' };
  $('#sheet').innerHTML = `<h3 style="margin:0 0 6px">${id ? 'Edit event' : 'New event'}</h3>
  <label>What is it?</label><input id="f-t" value="${esc(e.title)}" placeholder="e.g. Amma’s birthday, Goa trip">
  <div class="two"><div><label>Category</label><select id="f-c">${Object.entries(CATS).map(([k, v]) => `<option value="${k}" ${k === (e.cat || 'other') ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></div>
  <div><label>Time (optional)</label><input id="f-tm" type="time" value="${e.time || ''}"></div></div>
  <div class="two"><div><label>Date</label><input id="f-d" type="date" value="${e.date}"></div><div><label>End date (multi-day trips)</label><input id="f-e" type="date" value="${e.end || ''}"></div></div>
  <div class="two"><div><label>Repeat</label><select id="f-r">${['none', 'yearly', 'monthly', 'weekly'].map(o => `<option ${o === (e.repeat || 'none') ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
  <div><label>Remind me</label><select id="f-m">${[[-1, 'No reminder'], [0, 'On the day'], [1, '1 day before'], [3, '3 days before'], [7, '1 week before'], [14, '2 weeks before']].map(([v, l]) => `<option value="${v}" ${Number(e.remind) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>
  <label>Checklist (one item per line)</label><textarea id="f-i" rows="4" placeholder="Book tickets&#10;Pack charger">${esc((e.items || []).map(i => i.t).join('\n'))}</textarea>
  <label>Day-by-day itinerary (one line per day, needs an end date)</label><textarea id="f-p" rows="4" placeholder="Beach and seafood lunch&#10;Old Goa churches">${esc(e.plan || '')}</textarea>
  <div style="display:flex;gap:8px;margin-top:14px"><button class="p" data-a="saveev" data-e="${id || ''}" style="flex:1">Save</button><button data-a="close">Cancel</button>${id ? '<button data-a="delev" data-e="' + id + '" style="color:var(--miss)">Delete</button>' : ''}</div>`;
  $('#modal').hidden = false;
}
function saveEv(id) {
  const title = $('#f-t').value.trim(), date = $('#f-d').value;
  let end = $('#f-e').value;
  if (!title || !date) { alert('Please add a title and a date.'); return; }
  if (end && end < date) end = '';
  const old = S.events.find(x => x.id === id), prev = Object.fromEntries(((old && old.items) || []).map(i => [i.t, i.d]));
  const items = $('#f-i').value.split('\n').map(s => s.trim()).filter(Boolean).map(t => ({ t, d: !!prev[t] }));
  const ev = { id: id || uid(), title, cat: $('#f-c').value, date, end, time: $('#f-tm').value, repeat: $('#f-r').value, remind: Number($('#f-m').value), items, plan: $('#f-p').value.trim() };
  if (old) Object.assign(old, ev); else S.events.push(ev);
  sel = date; view = parse(date); view.setDate(1);
  $('#modal').hidden = true; save(); render();
}

/* ---------- books, words, dashboard ---------- */
let per = 'week', poff = 0, rd = today(), wq = '', wf = 'all', card = null;
const bookById = id => S.books.find(b => b.id === id);
const pagesOn = ds => Object.values(S.reads[ds] || {}).reduce((a, b) => a + b, 0);
const wordsOn = ds => S.words.filter(w => w.date === ds).length;
const pagesFor = id => Object.values(S.reads).reduce((a, d) => a + (d[id] || 0), 0);
const srcName = w => { const b = bookById(w.src); return b ? b.title : (w.srcText || ''); };
const hdone = (h, ds) => h.auto === 'read' ? pagesOn(ds) > 0 : h.auto === 'vocab' ? wordsOn(ds) > 0 : (S.done[ds] || []).includes(h.id);
const bname = id => (bookById(id) || { title: '(deleted book)' }).title;
const box = (n, l) => `<div><b>${n}</b><span class="mute">${l}</span></div>`;
const dayExtras = ds => { const p = pagesOn(ds), w = S.words.filter(x => x.date === ds); return `<div style="margin-top:10px"><b>Reading and words</b><div class="mute">${p ? '📖 ' + p + ' pages read' : 'No pages logged'}${w.length ? ' · 🔤 ' + w.map(x => esc(x.w)).join(', ') : ''}</div></div>`; };

function range() {
  const t = new Date(); t.setHours(0, 0, 0, 0); let a, b, label;
  const sd = d => d.toLocaleDateString('en', { day: 'numeric', month: 'short' });
  if (per === 'week') { a = new Date(t); a.setDate(a.getDate() - (a.getDay() + 6) % 7 + poff * 7); b = new Date(a); b.setDate(b.getDate() + 6); label = sd(a) + ' – ' + sd(b) + ', ' + b.getFullYear(); }
  else if (per === 'month') { a = new Date(t.getFullYear(), t.getMonth() + poff, 1); b = new Date(a.getFullYear(), a.getMonth() + 1, 0); label = a.toLocaleString('en', { month: 'long', year: 'numeric' }); }
  else { a = new Date(t.getFullYear() + poff, 0, 1); b = new Date(a.getFullYear(), 11, 31); label = String(a.getFullYear()); }
  return { a: fmt(a), b: fmt(b), label };
}
function stats(r) {
  const t = today(), inR = d => d >= r.a && d <= r.b;
  let pages = 0, days = 0, best = 0, poss = 0, done = 0, full = 0, miss = 0, ev = 0; const byBook = {};
  Object.keys(S.reads).forEach(d => {
    if (!inR(d)) return;
    const n = pagesOn(d); if (n > 0) { pages += n; days++; best = Math.max(best, n); }
    Object.entries(S.reads[d]).forEach(([id, k]) => { byBook[id] = (byBook[id] || 0) + k; });
  });
  for (let d = r.a; d <= r.b && d <= t; d = addDays(d, 1)) {
    S.habits.filter(h => h.start <= d).forEach(h => { poss++; if (hdone(h, d)) done++; });
    const st = hstat(d); if (st === 'full') full++; if (st === 'miss') miss++;
  }
  for (let d = r.a; d <= r.b; d = addDays(d, 1)) S.events.forEach(e => { if (isStart(e, d)) ev++; });
  return {
    pages, days, best, avg: days ? Math.round(pages / days) : 0, full, miss, ev, pct: poss ? Math.round(done / poss * 100) : 0,
    fin: S.books.filter(b => b.status === 'done' && b.finished && inR(b.finished)).length,
    started: S.books.filter(b => b.started && inR(b.started)).length,
    words: S.words.filter(w => inR(w.date)).length, mast: S.words.filter(w => w.mDate && inR(w.mDate)).length,
    top: Object.entries(byBook).sort((x, y) => y[1] - x[1]).slice(0, 5)
  };
}
function chart(r) {
  const bars = [];
  if (per === 'year') for (let m = 0; m < 12; m++) { const pre = r.a.slice(0, 4) + '-' + pad(m + 1); bars.push({ l: 'JFMAMJJASOND'[m], v: Object.keys(S.reads).filter(d => d.startsWith(pre)).reduce((x, d) => x + pagesOn(d), 0) }); }
  else for (let d = r.a; d <= r.b; d = addDays(d, 1)) bars.push({ l: per === 'week' ? parse(d).toLocaleDateString('en', { weekday: 'narrow' }) : String(parse(d).getDate()), v: pagesOn(d) });
  const mx = Math.max(1, ...bars.map(x => x.v));
  return `<div style="display:flex;gap:3px;align-items:flex-end;height:96px">${bars.map(x => `<div style="flex:1;text-align:center"><div title="${x.v} pages" style="background:var(--acc);border-radius:4px 4px 0 0;height:${Math.round(x.v / mx * 70)}px;min-height:${x.v ? 2 : 0}px"></div><div class="mute" style="font-size:10px">${x.l}</div></div>`).join('')}</div><div class="mute" style="margin-top:4px">Pages read ${per === 'year' ? 'per month' : 'per day'}</div>`;
}
function dashBar() {
  const r = range();
  return `<div class="bar"><span>${['week', 'month', 'year'].map(p => `<button data-a="per" data-p="${p}" class="${per === p ? 'p' : ''}">${p[0].toUpperCase() + p.slice(1)}</button>`).join(' ')}</span><span><button data-a="pprev">‹</button> <b style="margin:0 4px">${r.label}</b> <button data-a="pnext">›</button></span></div>`;
}
function rDash() {
  const r = range(), s = stats(r);
  const greeting = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening';
  const quick = [
    ['cal','▦','Calendar','See your schedule and plan ahead'],
    ['daily','☷','Daily tasks','Keep your priorities moving'],
    ['books','▤','Reading room','Track books, pages and notes'],
    ['words','Aa','Vocabulary','Build your personal word bank'],
    ['week','◷','Weekly review','Review progress and reset'],
    ['quotes','❝','Collected thoughts','Keep ideas worth returning to']
  ];
  $('#v-dash').innerHTML = `
    <section class="world-welcome">
      <div class="world-welcome-copy">
        <div class="world-kicker">KAIROS / YOUR PERSONAL WORKSPACE</div>
        <h2>${greeting}.</h2>
        <p>A clear view of what you're building, learning and making time for.</p>
      </div>
      <div class="world-welcome-actions">
        <button class="world-outline-action" data-t="cal">View calendar <span>↗</span></button>
        <button class="p world-create-action" data-a="new">＋ Add an event</button>
      </div>
    </section>
    <section class="world-metrics">
      <article class="world-metric metric-gold"><span>READING</span><strong>${s.pages}</strong><small>Pages read · ${r.label}</small></article>
      <article class="world-metric metric-olive"><span>LEARNING</span><strong>${s.words}</strong><small>Words added · ${r.label}</small></article>
      <article class="world-metric metric-rose"><span>CONSISTENCY</span><strong>${s.pct}%</strong><small>Tasks completed</small></article>
      <article class="world-metric metric-stone"><span>ON THE CALENDAR</span><strong>${s.ev}</strong><small>Events in this period</small></article>
    </section>
    <section class="world-dashboard-grid">
      <article class="world-feature-card world-reading-card">
        <div class="world-card-heading"><div><span class="world-card-kicker">YOUR READING LIFE</span><h3>Reading overview</h3></div><button class="world-text-link" data-t="books">Open reading room ↗</button></div>
        <div class="world-reading-stats">
          <div><strong>${s.days}</strong><span>Reading days</span></div>
          <div><strong>${s.avg}</strong><span>Average pages / day</span></div>
          <div><strong>${s.fin}</strong><span>Books completed</span></div>
        </div>
        <div class="world-chart-wrap">${chart(r)}</div>
        ${s.top.length ? '<div class="world-top-books">'+s.top.slice(0,3).map(([id,n])=>'<div class="world-book-row"><span>'+esc(bname(id))+'</span><b>'+n+' pages</b></div>').join('')+'</div>' : '<p class="world-empty-note">Your reading activity will appear here as you log pages.</p>'}
      </article>
      <article class="world-feature-card world-focus-card">
        <div class="world-card-heading"><div><span class="world-card-kicker">MAKE TODAY COUNT</span><h3>Your focus</h3></div><span class="world-focus-mark">✳</span></div>
        <p class="world-focus-intro">A small set of useful places to keep your day in motion.</p>
        <div class="world-focus-list">
          <button data-t="daily"><span class="world-focus-icon">☷</span><span><b>Daily tasks</b><small>What needs your attention</small></span><i>↗</i></button>
          <button data-t="cal"><span class="world-focus-icon">▦</span><span><b>Calendar</b><small>Appointments and plans</small></span><i>↗</i></button>
          <button data-t="week"><span class="world-focus-icon">◷</span><span><b>Weekly review</b><small>Look back and plan forward</small></span><i>↗</i></button>
        </div>
      </article>
    </section>
    <section class="world-tools-section">
      <div class="world-section-heading"><div><span class="world-card-kicker">YOUR TOOLKIT</span><h3>Pick up where you left off</h3></div><span>QUICK ACCESS</span></div>
      <div class="world-tools-grid">${quick.map(([tab,icon,title,desc])=>'<button class="world-tool-tile" data-t="'+tab+'"><span class="world-tool-icon">'+icon+'</span><span class="world-tool-copy"><b>'+title+'</b><small>'+desc+'</small></span><span class="world-tool-arrow">↗</span></button>').join('')}</div>
    </section>
    <div class="world-range-footer">${dashBar()}</div>
  `;
}

/* books */

const bookPalette = b => {
  const mood = (b.mood || '').toLowerCase();
  const palettes = {
    literary: ['#183c32','#c9a96e','#f1ecdf'], philosophy: ['#24364a','#c5a15b','#f0ede4'], leadership: ['#193d35','#c8a45e','#f2eddf'],
    history: ['#3b3428','#c8a45e','#f4eddd'], business: ['#183d3b','#c7a45f','#f2eee3'],
    fiction: ['#44304a','#c99c87','#f4e9e3'],
    science: ['#183f4b','#81b9b1','#e8f0ec'], poetry: ['#493748','#d5ad9d','#f3ebe4'], spiritual: ['#252b3d','#c8ad70','#f3efe4']
  };
  const p = palettes[mood] || palettes.literary;
  return '--book-ink:'+p[0]+';--book-accent:'+p[1]+';--book-paper:'+p[2];
};
const bookCoverUrl = b => b.coverUrl || ('https://covers.openlibrary.org/b/title/' + encodeURIComponent(b.title || '') + '-M.jpg?default=false');
const bookRow = b => {
  const n = pagesFor(b.id), pc = b.pages ? Math.min(100, Math.round(n / b.pages * 100)) : 0;
  const palette = bookPalette(b);
  return `
    <article class="reading-book" style="${palette}">
      <div class="reading-cover">
        <img src="${bookCoverUrl(b)}" alt="Cover of ${esc(b.title)}" loading="lazy"
          onerror="this.style.display='none';this.nextElementSibling.hidden=false">
        <div class="cover-fallback" hidden><span>THE READING ROOM</span><strong>${esc(b.title)}</strong><small>${esc(b.author || 'A book in your collection')}</small></div>
      </div>
      <div class="reading-book-info">
        <div class="reading-book-kicker">${b.status === 'done' ? 'COMPLETED' : b.status === 'want' ? 'ON YOUR LIST' : 'CURRENTLY READING'}</div>
        <b>${esc(b.title)}</b>
        ${b.author ? '<span class="mute">by ' + esc(b.author) + '</span>' : ''}
        <div class="mute">${n}${b.pages ? ' / ' + b.pages : ''} pages ${b.rating ? ' · ' + '★'.repeat(b.rating) : ''}</div>
        ${b.pages ? `<div class="reading-progress"><span style="width:${pc}%"></span></div>` : ''}
        ${b.thoughts ? '<p class="reading-thought">“' + esc(b.thoughts.slice(0,100)) + (b.thoughts.length > 100 ? '…' : '') + '”</p>' : ''}
        <div class="reading-actions"><button class="g" data-a="viewbook" data-b="${b.id}">Journal</button><button class="g" data-a="editbook" data-b="${b.id}">Edit</button></div>
      </div>
    </article>`;
};
function rBooks() {
  const r = range(), s = stats(r), opts = S.books.filter(b => b.status !== 'done');
  const entries = Object.entries(S.reads[rd] || {}).map(([id, n]) => `<div class="book-log-row"><span>${esc(bname(id))}</span><b>${n} pages</b><button class="g" data-a="unlog" data-d="${rd}" data-b="${id}" aria-label="Remove reading log">×</button></div>`).join('');
  const grp = (st, ttl, note) => {
    const l = S.books.filter(b => b.status === st);
    return l.length ? `<section class="book-shelf"><div class="book-shelf-heading"><div><span class="book-section-kicker">YOUR LIBRARY</span><h3>${ttl}</h3><p>${note}</p></div><span class="book-count">${l.length.toString().padStart(2,'0')} TITLES</span></div><div class="book-grid">${l.map(bookRow).join('')}</div></section>` : '';
  };
  $('#v-books').innerHTML = `
    <section class="books-hero">
      <div><span class="books-overline">THE READING ROOM</span><h2>A library of ideas.</h2><p>Keep track of what you're reading, what you've finished and the thoughts worth keeping.</p></div>
      <button class="book-add-button" data-a="newbook">＋ Add a book</button>
    </section>
    <section class="books-stat-row">
      <article><span>PAGE COUNT</span><strong>${s.pages}</strong><small>Pages read · ${r.label}</small></article>
      <article><span>READING DAYS</span><strong>${s.days}</strong><small>Days spent reading</small></article>
      <article><span>COMPLETED</span><strong>${s.fin}</strong><small>Books finished</small></article>
    </section>
    <section class="book-log-panel">
      <div class="book-log-heading"><div><span class="book-section-kicker">DAILY PROGRESS</span><h3>Log your reading</h3><p>Record the pages you read and keep your progress moving.</p></div><label class="book-date-label">READING DATE<input id="lg-d" type="date" value="${rd}" max="${today()}"></label></div>
      ${opts.length ? `<div class="book-log-controls"><select id="lg-b" aria-label="Choose a book">${opts.map(b => `<option value="${b.id}">${esc(b.title)}</option>`).join('')}</select><input id="lg-n" type="number" min="1" placeholder="Pages read" aria-label="Pages read"><button class="book-log-submit" data-a="logpages">Add pages <span>↗</span></button></div>` : '<p class="book-empty-inline">Add a book to your reading list to start logging pages.</p>'}
      <div class="book-log-entries">${entries || '<span class="book-empty-inline">No pages logged for this date yet.</span>'}</div><div class="book-log-total">TOTAL FOR ${nice(rd).toUpperCase()} <strong>${pagesOn(rd)} PAGES</strong></div>
    </section>
    ${grp('reading','Currently reading','Books in progress, with your reading notes and progress.') || '<section class="book-empty-shelf"><span class="book-section-kicker">START HERE</span><h3>Your current read belongs here.</h3><p>Add a book and it will appear on this shelf.</p></section>'}
    ${grp('want','On the reading list','Books you want to make time for.')}
    ${grp('done','Finished collection','A record of the books you have completed.')}
  `;
}
function logPages() {
  const id = $('#lg-b').value, n = Math.round(Number($('#lg-n').value));
  if (!id || !(n > 0)) { alert('Pick a book and enter the number of pages.'); return; }
  const day = S.reads[rd] || (S.reads[rd] = {}); day[id] = (day[id] || 0) + n;
  const b = bookById(id);
  if (b.status === 'want') { b.status = 'reading'; b.started = b.started || rd; }
  if (b.pages && pagesFor(id) >= b.pages && b.status !== 'done') { b.status = 'done'; b.finished = rd; }
  save(); render();
}

function viewBook(id) {
  const b = bookById(id);
  if (!b) {
    alert('Book not found.');
    return;
  }

  const words = S.words.filter(w => w.src === id);
  const pageCount = pagesFor(id);
  const stars = b.rating ? '★'.repeat(b.rating) + '☆'.repeat(5 - b.rating) : 'Not rated';

  const wordSection = words.length
    ? words.map(w => `
        <article class="word">
          <h3>${esc(w.w)}</h3>
          <p>${esc(w.meaning || '')}</p>
          ${w.example ? `<blockquote>${esc(w.example)}</blockquote>` : ''}
        </article>
      `).join('')
    : '<p class="empty">No vocabulary saved from this book yet.</p>';

  const review = b.thoughts
    ? esc(b.thoughts)
    : 'No review written yet.';

  const notes = b.notes
    ? esc(b.notes)
    : 'No favourite quotes or notes saved yet.';

  const preview = window.open('', '_blank');

  if (!preview) {
    alert('Your browser blocked the preview. Allow pop-ups for this planner and try again.');
    return;
  }

  preview.document.open();
  preview.document.write(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(b.title)} — Reading Journal</title>
<style>
  * { box-sizing: border-box; }

  body {
    margin: 0;
    background: #eeeae3;
    color: #25251f;
    font-family: Georgia, "Times New Roman", serif;
    line-height: 1.8;
  }

  .toolbar {
    position: sticky;
    top: 0;
    z-index: 5;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 12px 20px;
    background: rgba(255,255,255,.96);
    border-bottom: 1px solid #dedbd3;
    font-family: Arial, sans-serif;
  }

  .toolbar button {
    border: 1px solid #d2cfc6;
    background: white;
    border-radius: 8px;
    padding: 9px 14px;
    cursor: pointer;
    font-size: 13px;
  }

  .book {
    max-width: 850px;
    margin: 35px auto;
    padding: 0 20px;
  }

  .page {
    background: #fffefa;
    min-height: 650px;
    padding: clamp(28px, 7vw, 76px);
    margin-bottom: 28px;
    box-shadow: 0 8px 35px rgba(0,0,0,.07);
    border: 1px solid #e5e0d5;
    overflow-wrap: anywhere;
  }

  .cover {
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-height: 720px;
    text-align: center;
    border-top: 7px solid #8c9274;
  }

  .eyebrow {
    font: 11px Arial, sans-serif;
    letter-spacing: 3px;
    text-transform: uppercase;
    color: #85856f;
  }

  h1 {
    font-size: clamp(34px, 7vw, 56px);
    line-height: 1.15;
    margin: 28px 0 12px;
    font-weight: normal;
  }

  h2 {
    font-size: 29px;
    font-weight: normal;
    line-height: 1.3;
    margin: 0 0 28px;
  }

  h3 {
    font-size: 20px;
    font-weight: normal;
  }

  .author {
    color: #77766b;
    font-size: 18px;
  }

  .meta {
    margin-top: 45px;
    color: #77766b;
    font: 13px/2 Arial, sans-serif;
  }

  .section-label {
    font: 11px Arial, sans-serif;
    letter-spacing: 2px;
    text-transform: uppercase;
    color: #85856f;
    margin-bottom: 22px;
  }

  .content {
    white-space: pre-wrap;
    font-size: 17px;
  }

  .quotes {
    white-space: pre-wrap;
    font-size: 18px;
    line-height: 2;
  }

  .word {
    padding: 12px 0;
    border-bottom: 1px solid #e8e3da;
  }

  .word h3 { margin-bottom: 2px; }
  .word p { margin-top: 0; }

  blockquote {
    margin: 12px 0;
    padding-left: 18px;
    border-left: 2px solid #a5a58c;
    color: #656458;
    font-style: italic;
  }

  .empty { color: #929084; font-style: italic; }

  .footer {
    margin-top: 60px;
    padding-top: 16px;
    border-top: 1px solid #e5e0d5;
    font: 10px Arial, sans-serif;
    letter-spacing: 1.5px;
    color: #969486;
    text-align: center;
  }

  @media (max-width: 600px) {
    .book { padding: 0 10px; margin: 18px auto; }
    .page { padding: 28px 22px; min-height: 500px; }
    .cover { min-height: 580px; }
    .toolbar { padding: 10px; }
  }

  @media print {
    body { background: white; }
    .toolbar { display: none; }
    .book { max-width: none; padding: 0; margin: 0; }
    .page {
      box-shadow: none;
      border: none;
      margin: 0;
      min-height: 0;
      padding: 20mm 18mm;
      break-after: page;
    }
    .cover { min-height: 240mm; }
    .page:last-child { break-after: auto; }
  }
</style>
</head>
<body>
  <div class="toolbar">
    <span>MY READING JOURNAL</span>
    <div>
      <button onclick="window.print()">Print / Save PDF</button>
      <button onclick="window.close()">Close preview</button>
    </div>
  </div>

  <main class="book">
    <section class="page cover">
      <div class="eyebrow">My Reading Journal</div>
      <h1>${esc(b.title)}</h1>
      <div class="author">${b.author ? 'by ' + esc(b.author) : ''}</div>
      <div class="meta">
        ${b.status === 'done' ? 'BOOK COMPLETED' : 'READING NOTES'}<br>
        ${b.finished ? 'Finished on ' + esc(b.finished) : ''}<br>
        ${b.pages ? esc(String(b.pages)) + ' pages' : ''}<br>
        ${pageCount} pages logged<br>
        ${stars}
      </div>
      <div class="footer">A BOOK READ · A THOUGHT KEPT</div>
    </section>

    <section class="page">
      <div class="section-label">01 — My reflection</div>
      <h2>What I took from this book</h2>
      <div class="content">${review}</div>
      <div class="footer">${esc(b.title)} · MY READING JOURNAL</div>
    </section>

    <section class="page">
      <div class="section-label">02 — Passages worth keeping</div>
      <h2>Favourite quotes & notes</h2>
      <div class="quotes">${notes}</div>
      <div class="footer">${esc(b.title)} · MY READING JOURNAL</div>
    </section>

    <section class="page">
      <div class="section-label">03 — Vocabulary</div>
      <h2>Words I learned</h2>
      ${wordSection}
      <div class="footer">${esc(b.title)} · MY READING JOURNAL</div>
    </section>
  </main>
</body>
</html>`);
  preview.document.close();
}

function openBook(id) {
  const b = bookById(id) || { title: '', author: '', pages: '', status: 'reading', started: today(), finished: '', rating: 0, thoughts: '', notes: '' };
  const ws = id ? S.words.filter(w => w.src === id) : [];
  $('#sheet').innerHTML = `<h3 style="margin:0 0 6px">${id ? 'Book' : 'New book'}</h3>
  <label>Title</label><input id="b-t" value="${esc(b.title)}">
  <div class="two"><div><label>Author</label><input id="b-a" value="${esc(b.author)}"></div><div><label>Total pages</label><input id="b-p" type="number" min="1" value="${b.pages || ''}"></div></div>
  <div class="two"><div><label>Status</label><select id="b-s">${[['want', 'Want to read'], ['reading', 'Reading'], ['done', 'Finished']].map(([v, l]) => `<option value="${v}" ${b.status === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div><div><label>Reading atmosphere</label><select id="b-mood">${[['business','Business'],['leadership','Leadership'],['philosophy','Philosophy'],['history','History'],['science','Science'],['literary','Literary'],['fiction','Fiction'],['poetry','Poetry'],['spiritual','Spiritual']].map(([v,l]) => `<option value="${v}" ${(b.mood || 'literary') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div><div class="two"><div><label>My rating</label><select id="b-r">${[0, 1, 2, 3, 4, 5].map(n => `<option value="${n}" ${b.rating === n ? 'selected' : ''}>${n ? '★'.repeat(n) : 'Not rated'}</option>`).join('')}</select></div></div>
  <div class="two"><div><label>Started</label><input id="b-st" type="date" value="${b.started || ''}"></div><div><label>Finished</label><input id="b-f" type="date" value="${b.finished || ''}"></div></div>
  <label>My thoughts and review</label><textarea id="b-th" rows="5">${esc(b.thoughts)}</textarea>
  <label>Favourite quotes and notes</label><textarea id="b-n" rows="3">${esc(b.notes)}</textarea>
  ${id ? `<div class="mute" style="margin-top:8px">${pagesFor(id)} pages logged · ${ws.length} words learned from this book${ws.length ? ': ' + ws.slice(0, 8).map(w => esc(w.w)).join(', ') : ''}</div>` : ''}
  <div style="display:flex;gap:8px;margin-top:14px"><button class="p" data-a="savebook" data-b="${id || ''}" style="flex:1">Save</button><button data-a="close">Cancel</button>${id ? '<button data-a="delbook" data-b="' + id + '" style="color:var(--miss)">Delete</button>' : ''}</div>`;
  $('#modal').hidden = false;
}
function saveBook(id) {
  const title = $('#b-t').value.trim();
  if (!title) { alert('Please add a title.'); return; }
  const st = $('#b-s').value;
  const o = { title, author: $('#b-a').value.trim(), mood: $('#b-mood').value, pages: Number($('#b-p').value) || 0, status: st, rating: Number($('#b-r').value), started: $('#b-st').value, finished: $('#b-f').value, thoughts: $('#b-th').value.trim(), notes: $('#b-n').value.trim() };
  if (st !== 'want' && !o.started) o.started = today();
  if (st === 'done' && !o.finished) o.finished = today();
  if (st !== 'done') o.finished = '';
  const old = bookById(id);
  if (old) Object.assign(old, o); else S.books.push(Object.assign({ id: uid() }, o));
  $('#modal').hidden = true; save(); render();
}
function delBook(id) {
  const b = bookById(id);
  S.words.forEach(w => { if (w.src === id) { w.src = ''; w.srcText = b.title; } });
  Object.keys(S.reads).forEach(d => { delete S.reads[d][id]; if (!Object.keys(S.reads[d]).length) delete S.reads[d]; });
  S.books = S.books.filter(x => x.id !== id); $('#modal').hidden = true; save(); render();
}

/* words */
function rWords() {
  const r = range(), s = stats(r);
  $('#v-words').innerHTML = `<div class="card">${dashBar()}<div class="stat">${box(s.words, 'new words')}${box(s.mast, 'mastered')}${box(S.words.length, 'words in total')}</div></div>
  <div class="card"><div class="bar"><b>My words</b><span><button data-a="practice">Practice</button> <button class="p" data-a="newword">+ Add word</button></span></div>
  <div style="display:flex;gap:8px;margin-bottom:6px"><input id="wq" placeholder="Search words or meanings" value="${esc(wq)}"><select id="wf" style="max-width:130px">${[['all', 'All'], ['learning', 'Learning'], ['mastered', 'Mastered']].map(([v, l]) => `<option value="${v}" ${wf === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
  <div id="wlist">${wlist()}</div></div>`;
}
function wlist() {
  const q = wq.toLowerCase();
  const l = S.words.filter(w => (wf === 'all' || (wf === 'mastered') === !!w.mastered) && (!q || (w.w + ' ' + w.meaning + ' ' + srcName(w)).toLowerCase().includes(q))).sort((a, b) => b.date.localeCompare(a.date));
  return l.map(w => `<div class="row" style="align-items:flex-start"><div class="grow"><b>${esc(w.w)}</b> ${w.mastered ? '<span class="tag" style="background:var(--ok)">mastered</span>' : ''}<div>${esc(w.meaning)}</div>${w.example ? `<div class="mute"><i>“${esc(w.example)}”</i></div>` : ''}<div class="mute">${srcName(w) ? 'From ' + esc(srcName(w)) + ' · ' : ''}${w.date}</div></div><button class="g" data-a="editword" data-w="${w.id}">Edit</button></div>`).join('') || '<div class="mute">No words yet. Add the first one you come across while reading.</div>';
}
function openWord(id) {
  const w = S.words.find(x => x.id === id) || { w: '', meaning: '', src: '', srcText: '', example: '', date: today(), mastered: false };
  $('#sheet').innerHTML = `<h3 style="margin:0 0 6px">${id ? 'Edit word' : 'New word'}</h3>
  <label>Word</label><input id="w-w" value="${esc(w.w)}">
  <label>Meaning</label><textarea id="w-m" rows="2">${esc(w.meaning)}</textarea>
  <label>Where did I find it?</label><select id="w-s"><option value="">Not a book</option>${S.books.map(b => `<option value="${b.id}" ${w.src === b.id ? 'selected' : ''}>${esc(b.title)}</option>`).join('')}</select>
  <input id="w-o" placeholder="Or type another source (article, movie, chat)" value="${esc(w.srcText || '')}" style="margin-top:6px">
  <label>Sentence where I saw it (optional)</label><textarea id="w-e" rows="2">${esc(w.example || '')}</textarea>
  <div class="two"><div><label>Date learned</label><input id="w-d" type="date" value="${w.date}"></div><div><label>Status</label><select id="w-ms"><option value="0">Learning</option><option value="1" ${w.mastered ? 'selected' : ''}>Mastered</option></select></div></div>
  <div style="display:flex;gap:8px;margin-top:14px"><button class="p" data-a="saveword" data-w="${id || ''}" style="flex:1">Save</button><button data-a="close">Cancel</button>${id ? '<button data-a="delword" data-w="' + id + '" style="color:var(--miss)">Delete</button>' : ''}</div>`;
  $('#modal').hidden = false;
}
function saveWord(id) {
  const w = $('#w-w').value.trim(), m = $('#w-m').value.trim();
  if (!w || !m) { alert('Please add the word and its meaning.'); return; }
  const mast = $('#w-ms').value === '1', src = $('#w-s').value;
  const old = S.words.find(x => x.id === id);
  const o = { w, meaning: m, src, srcText: src ? '' : $('#w-o').value.trim(), example: $('#w-e').value.trim(), date: $('#w-d').value || today(), mastered: mast, mDate: mast ? ((old && old.mDate) || today()) : '' };
  if (old) Object.assign(old, o); else S.words.push(Object.assign({ id: uid() }, o));
  $('#modal').hidden = true; save(); render();
}
/* ---------- personal quotes ---------- */
function rQuotes() {
  if (!Array.isArray(S.quotes)) S.quotes = [];
  const list = S.quotes.slice().sort((a,b) => (b.created || '').localeCompare(a.created || ''));
  $('#v-quotes').innerHTML = `<div class="quotes-intro"><div class="quotes-kicker">YOUR PERSONAL COLLECTION</div><h2>Words worth remembering.</h2><p>Save the thoughts, lessons and lines you want to carry with you.</p></div>
  <div class="card"><div class="bar"><div><b>My collection</b><div class="mute">${list.length} saved ${list.length === 1 ? 'quote' : 'quotes'}</div></div><button class="p" data-a="newquote">+ Add quote</button></div>
  ${list.length ? `<div class="quotes-grid">${list.map(q => `<article class="quote-mini"><div class="mini-mark">“</div><blockquote>${esc(q.text)}</blockquote><div class="mini-author">— ${esc(q.author || 'Unknown author')}</div>${q.note ? `<div class="quote-note">${esc(q.note)}</div>` : ''}${q.sourceBookId ? `<div class="mute">From PDF · page ${Number(q.page)||1}</div>` : ''}<div class="quote-card-actions"><button data-a="editquote" data-q="${q.id}">Edit</button><button class="quote-delete" data-a="delquote" data-q="${q.id}">Delete</button></div></article>`).join('')}</div>` : `<div class="quotes-empty"><div class="quotes-mark">“</div><h3>Your collection starts here.</h3><p>Add a quote that inspires you, challenges you or reminds you of something important.</p><button class="p" data-a="newquote">Add your first quote</button></div>`}</div>`;
}
function openQuote(id) {
  if (!Array.isArray(S.quotes)) S.quotes = [];
  const q = S.quotes.find(x => x.id === id) || {text:'',author:'',note:''};
  $('#sheet').innerHTML = `<h3 style="margin:0 0 6px">${id ? 'Edit quote' : 'Add a quote'}</h3><div class="mute">Keep a thought worth coming back to.</div><label>Quote</label><textarea id="q-text" rows="5" placeholder="Write or paste your favourite quote...">${esc(q.text)}</textarea><label>Author</label><input id="q-author" placeholder="Who said it?" value="${esc(q.author || '')}"><label>My notes (optional)</label><textarea id="q-note" rows="3" placeholder="Why does this quote matter to you?">${esc(q.note || '')}</textarea><div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap"><button class="p" data-a="savequote" data-q="${id || ''}" style="flex:1">Save quote</button><button data-a="close">Cancel</button>${id ? `<button class="quote-delete" data-a="delquote" data-q="${id}">Delete</button>` : ''}</div>`;
  $('#modal').hidden = false;
}
function saveQuote(id) {
  const text = $('#q-text').value.trim(), author = $('#q-author').value.trim(), note = $('#q-note').value.trim();
  if (!text) { alert('Please enter a quote before saving.'); return; }
  if (!Array.isArray(S.quotes)) S.quotes = [];
  const old = S.quotes.find(q => q.id === id);
  const item = {id: id || uid(), text, author, note, created: (old && old.created) || new Date().toISOString()};
  if (old) Object.assign(old, item); else S.quotes.push(item);
  $('#modal').hidden = true; save(); render();
}
function delQuote(id) {
  if (!confirm('Delete this quote from your collection?')) return;
  S.quotes = (S.quotes || []).filter(q => q.id !== id);
  $('#modal').hidden = true; save(); render();
}

function practice() {
  const pool = S.words.filter(w => !w.mastered);
  $('#modal').hidden = false;
  if (!pool.length) { $('#sheet').innerHTML = '<h3 style="margin:0 0 6px">Practice</h3><div>Nothing to practise right now. Add new words first.</div><button data-a="close" style="margin-top:12px">Close</button>'; return; }
  card = pool[Math.floor(Math.random() * pool.length)];
  $('#sheet').innerHTML = `<h3 style="margin:0 0 6px">Practice</h3><div style="font-size:28px;font-weight:700;margin:14px 0">${esc(card.w)}</div><div id="ans" class="mute" style="min-height:64px">Try to recall the meaning first.</div><div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><button data-a="reveal">Show meaning</button><button data-a="again">Next word</button><button class="p" data-a="got">I know it</button><button data-a="close">Close</button></div>`;
}

/* ---------- settings, backup ---------- */
function openCfg() {
  const c = cfg();
  $('#sheet').innerHTML = `<h3 style="margin:0 0 6px">Settings</h3>
  <label>OpenAI API key (stays in this browser only)</label><input id="c-k" type="password" value="${esc(c.key || '')}" placeholder="sk-...">
  <label>Model</label><input id="c-m" value="${esc(c.model || 'gpt-4o-mini')}">
  <div class="mute" style="margin-top:8px">Your key is sent only to api.openai.com. Do not use this on a shared computer, and never commit a key to GitHub.</div>
  <label>Backup</label><div style="display:flex;gap:8px"><button data-a="export">Download backup</button><button data-a="import">Restore backup</button></div>
  <input id="c-f" type="file" accept=".json" hidden>
  <div style="display:flex;gap:8px;margin-top:14px"><button class="p" data-a="savecfg" style="flex:1">Save</button><button data-a="close">Close</button></div>`;
  $('#modal').hidden = false;
  $('#c-f').onchange = async e => {
    try { const d = JSON.parse(await e.target.files[0].text()); if (!Array.isArray(d.events)) throw 0; S = Object.assign(BLANK(), d); save(); $('#modal').hidden = true; render(); } catch (x) { alert('That file is not a valid planner backup.'); }
  };
}
function exportData() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }));
  a.download = 'planner-backup-' + today() + '.json'; a.click();
}

/* ---------- AI friend (OpenAI) ---------- */
async function gpt(system, user, json) {
  const c = cfg();
  if (!c.key) throw { nokey: 1 };
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + c.key },
    body: JSON.stringify({ model: c.model || 'gpt-4o-mini', messages: [{ role: 'system', content: system }, { role: 'user', content: user }], ...(json ? { response_format: { type: 'json_object' } } : {}) })
  });
  const j = await r.json();
  if (!r.ok) throw new Error((j.error && j.error.message) || 'Request failed (' + r.status + ')');
  return j.choices[0].message.content;
}
const errText = e => e && e.nokey ? 'Add your OpenAI API key in ⚙️ Settings first.' : 'Something went wrong: ' + (e && e.message || e);

function addMsg(who, text, extra) {
  const d = document.createElement('div'); d.className = 'm ' + who; d.textContent = text;
  $('#msgs').appendChild(d); if (extra) $('#msgs').appendChild(extra);
  d.scrollIntoView({ block: 'nearest' }); return d;
}
function proposal(p) {
  const box = document.createElement('div'); box.className = 'card'; box.style.margin = '0';
  const evs = (p.events || []).filter(e => e && e.title && /^\d{4}-\d{2}-\d{2}$/.test(e.date || ''));
  const habs = (p.habits || []).filter(Boolean);
  box.innerHTML = '<b>Suggested for your planner</b>' + evs.map(e => `<div class="row"><div class="grow"><b>${esc(e.title)}</b><div class="mute">${nice(e.date)}${e.end ? ' → ' + nice(e.end) : ''}${(e.items || []).length ? ' · ' + e.items.length + ' checklist items' : ''}${(e.plan || []).length ? ' · itinerary' : ''}</div></div></div>`).join('') + habs.map(h => `<div class="row"><span class="grow">Daily: ${esc(h)}</span></div>`).join('') + '<button class="p" style="margin-top:8px">Add all to my planner</button>';
  box.querySelector('button').onclick = function () {
    evs.forEach(e => S.events.push({ id: uid(), title: String(e.title), cat: CATS[e.cat] ? e.cat : 'other', date: e.date, end: /^\d{4}-\d{2}-\d{2}$/.test(e.end || '') && e.end >= e.date ? e.end : '', time: e.time || '', repeat: ['yearly', 'monthly', 'weekly'].includes(e.repeat) ? e.repeat : 'none', remind: Number.isFinite(Number(e.remind)) ? Number(e.remind) : 1, items: (e.items || []).map(t => ({ t: String(t), d: false })), plan: (e.plan || []).join('\n') }));
    habs.forEach(h => S.habits.push({ id: uid(), t: String(h), start: today() }));
    save(); render(); this.disabled = true; this.textContent = 'Added ✓';
  };
  return box;
}
async function ask() {
  const inp = $('#chatin'), text = inp.value.trim();
  if (!text) return;
  inp.value = ''; hist.push({ r: 'You', c: text }); addMsg('u', text);
  const wait = addMsg('a', 'Thinking…');
  const sys = `You are a warm, practical planning friend inside a personal calendar app. Today is ${today()}. Existing events: ${S.events.slice(0, 40).map(e => e.title + ' (' + e.date + ')').join('; ') || 'none'}. Existing daily tasks: ${S.habits.map(h => h.t).join('; ') || 'none'}.
Talk like a friend: short and kind. If key details are missing (exact dates, duration, who is going, budget, interests), ask at most 2 short questions and propose nothing yet. Once you have enough, propose concrete events with future dates, categories, reminders, ordered checklists (for trips: documents, bookings, packing, before-leaving tasks) and, for multi-day trips, an end date and one itinerary line per day. Suggest daily habits only when asked for a routine.
Reply with ONLY a JSON object: {"say":"message","events":[{"title":"","cat":"birthday|travel|bills|work|health|other","date":"YYYY-MM-DD","end":"YYYY-MM-DD or empty","time":"HH:MM or empty","repeat":"none|yearly|monthly|weekly","remind":1,"items":["..."],"plan":["Day 1 ...","Day 2 ..."]}],"habits":["..."]}. Use empty arrays when not proposing.`;
  try {
    const t = await gpt(sys, hist.map(m => m.r + ': ' + m.c).join('\n'), true);
    let p; try { p = JSON.parse(t); } catch (e) { p = { say: t }; }
    wait.remove(); hist.push({ r: 'Friend', c: p.say || '' });
    addMsg('a', p.say || '', (p.events && p.events.length) || (p.habits && p.habits.length) ? proposal(p) : null);
  } catch (e) { wait.textContent = errText(e); }
}

/* ---------- browser alerts ---------- */
function notify() {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  let n = {}; try { n = JSON.parse(localStorage.getItem('planner.notified') || '{}'); } catch (e) { }
  alerts().forEach(a => { const k = a.e.id + a.d; if (n[k]) return; n[k] = 1; try { new Notification(a.e.title, { body: 'Coming up ' + when(a.k) }); } catch (e) { } });
  try { localStorage.setItem('planner.notified', JSON.stringify(n)); } catch (e) { }
}
$('#bell').onclick = async () => {
  if (!('Notification' in window)) { alert('Alerts are not supported here. The banner at the top still shows reminders.'); return; }
  const p = await Notification.requestPermission();
  $('#bell').textContent = p === 'granted' ? '🔔 Alerts on' : '🔕 Alerts blocked'; notify();
};
$('#cfg').onclick = openCfg;
if ('Notification' in window && Notification.permission === 'granted') $('#bell').textContent = '🔔 Alerts on';

/* ---------- cloud sync (Supabase) ---------- */
const sb = (window.supabase && window.PLANNER_CFG) ? supabase.createClient(PLANNER_CFG.url, PLANNER_CFG.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null;
let user = null, pushT = null, cloud = 'out';
function badge() { $('#acct').textContent = !sb ? '☁️ Off' : cloud === 'ok' ? '☁️ Synced' : cloud === 'busy' ? '☁️ Syncing…' : cloud === 'err' ? '☁️ Offline' : '☁️ Sign in'; }
function push() {
  if (!sb || !user) return;
  S.ts = S.ts || Date.now(); clearTimeout(pushT); cloud = 'busy'; badge();
  pushT = setTimeout(async () => {
    const { error } = await sb.from('planner').upsert({ user_id: user.id, data: S, updated_at: new Date().toISOString() });
    cloud = error ? 'err' : 'ok'; badge();
  }, 800);
}
async function pull() {
  if (!sb || !user) return;
  cloud = 'busy'; badge();
  const { data, error } = await sb.from('planner').select('data').eq('user_id', user.id).maybeSingle();
  if (error) { cloud = 'err'; badge(); return; }
  const r = data && data.data;
  if (r && Array.isArray(r.events) && (r.ts || 0) > (S.ts || 0)) {
    try { localStorage.setItem('planner.prev', JSON.stringify(S)); } catch (e) { }
    S = Object.assign(BLANK(), r);
    try { localStorage.setItem('planner.v1', JSON.stringify(S)); } catch (e) { }
    render(); cloud = 'ok'; badge();
  } else if (!r || (S.ts || 0) > (r.ts || 0)) push();
  else { cloud = 'ok'; badge(); }
}
function openAcct() {
  if (!sb) { alert('Cloud sync needs an internet connection the first time. Reload and try again.'); return; }
  $('#sheet').innerHTML = user
    ? `<h3 style="margin:0 0 6px">Account</h3><div>Signed in as <b>${esc(user.email)}</b></div><div class="mute" style="margin-top:6px">Your planner syncs automatically across every device where you sign in.</div>
       <div style="display:flex;gap:8px;margin-top:14px"><button class="p" data-a="syncnow" style="flex:1">Sync now</button><button data-a="signout">Sign out</button><button data-a="close">Close</button></div>`
    : `<h3 style="margin:0 0 6px">Sign in to sync</h3><div class="mute">Use the same email and password on your phone and computer.</div>
       <label>Email</label><input id="a-e" type="email" autocomplete="email"><label>Password (6+ characters)</label><input id="a-p" type="password" autocomplete="current-password">
       <div id="a-m" class="mute" style="margin-top:8px"></div>
       <div style="display:flex;gap:8px;margin-top:14px"><button class="p" data-a="signin" style="flex:1">Sign in</button><button data-a="signup">Create account</button><button data-a="close">Close</button></div>`;
  $('#modal').hidden = false;
}
async function doAuth(up) {
  const email = $('#a-e').value.trim(), password = $('#a-p').value, m = $('#a-m');
  if (!email || password.length < 6) { m.textContent = 'Enter your email and a password of at least 6 characters.'; return; }
  m.textContent = 'Please wait…';
  const r = up ? await sb.auth.signUp({ email, password }) : await sb.auth.signInWithPassword({ email, password });
  if (r.error) { m.textContent = r.error.message; return; }
  if (!r.data.session) { m.textContent = 'Check your email to confirm your account, then sign in.'; return; }
  $('#modal').hidden = true;
}
if (sb) sb.auth.onAuthStateChange((ev, session) => { user = session ? session.user : null; if (user) setTimeout(pull, 0); else { cloud = 'out'; badge(); } });
$('#acct').onclick = openAcct;
document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); });
window.addEventListener('online', pull);
badge();

/* ---------- wiring ---------- */
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-t],[data-a]');
  if (!b) return;
  if (b.dataset.t) { tab = b.dataset.t; render(); document.querySelectorAll('.sec').forEach(s => { const active = s.id === 'v-' + tab; s.hidden = !active; s.classList.toggle('on', active); }); const main = document.querySelector('.workspace main') || document.querySelector('.workspace'); if (main) main.scrollTo({top:0,behavior:'instant'}); window.scrollTo({top:0,behavior:'instant'}); return; }
  const a = b.dataset.a;
  if (a === 'prev' || a === 'next') { sel = addDays(sel, a === 'next' ? 7 : -7); view = parse(sel); view.setDate(1); render(); }
  else if (a === 'now') { sel = today(); view = new Date(); view.setDate(1); render(); }
  else if (a === 'sel') { sel = b.dataset.d; render(); }
  else if (a === 'new') openForm(null, b.dataset.d);
  else if (a === 'edit') openForm(b.dataset.e);
  else if (a === 'close') $('#modal').hidden = true;
  else if (a === 'saveev') saveEv(b.dataset.e || null);
  else if (a === 'delev') { if (confirm('Delete this event?')) { S.events = S.events.filter(e => e.id !== b.dataset.e); $('#modal').hidden = true; save(); render(); } }
  else if (a === 'addhab') { const t = $('#newhab').value.trim(); if (t) { S.habits.push({ id: uid(), t, start: today() }); save(); render(); } }
  else if (a === 'delhab') { if (confirm('Remove this daily task? Past records stay.')) { S.habits = S.habits.filter(h => h.id !== b.dataset.h); save(); render(); } }
  else if (a === 'wprev') { wk--; reviewText = ''; render(); }
  else if (a === 'wnext') { wk++; reviewText = ''; render(); }
  else if (a === 'reflect') reflect();
  else if (a === 'savecfg') { localStorage.setItem('planner.cfg', JSON.stringify({ key: $('#c-k').value.trim(), model: $('#c-m').value.trim() })); $('#modal').hidden = true; }
  else if (a === 'export') exportData();
  else if (a === 'import') $('#c-f').click();
  else if (a === 'signin') doAuth(false);
  else if (a === 'signup') doAuth(true);
  else if (a === 'signout') { sb.auth.signOut(); $('#modal').hidden = true; }
  else if (a === 'syncnow') { $('#modal').hidden = true; pull(); }
  else if (a === 'per') { per = b.dataset.p; poff = 0; render(); }
  else if (a === 'pprev') { poff--; render(); }
  else if (a === 'pnext') { poff++; render(); }
  else if (a === 'newbook') openBook(null);
  else if (a === 'viewbook') viewBook(b.dataset.b);
  else if (a === 'editbook') openBook(b.dataset.b);
  else if (a === 'editbook') openBook(b.dataset.b);
  else if (a === 'savebook') saveBook(b.dataset.b || null);
  else if (a === 'delbook') { if (confirm('Delete this book and its reading log?')) delBook(b.dataset.b); }
  else if (a === 'logpages') logPages();
  else if (a === 'unlog') { const d = S.reads[b.dataset.d]; if (d) { delete d[b.dataset.b]; if (!Object.keys(d).length) delete S.reads[b.dataset.d]; save(); render(); } }
  else if (a === 'newword') openWord(null);
  else if (a === 'editword') openWord(b.dataset.w);
  else if (a === 'saveword') saveWord(b.dataset.w || null);
  else if (a === 'delword') { if (confirm('Delete this word?')) { S.words = S.words.filter(w => w.id !== b.dataset.w); $('#modal').hidden = true; save(); render(); } }
  else if (a === 'newquote') openQuote(null);
  else if (a === 'editquote') openQuote(b.dataset.q);
  else if (a === 'savequote') saveQuote(b.dataset.q || null);
  else if (a === 'delquote') delQuote(b.dataset.q);
  else if (a === 'practice' || a === 'again') practice();
  else if (a === 'reveal' && card) $('#ans').innerHTML = esc(card.meaning) + (card.example ? '<br><i>“' + esc(card.example) + '”</i>' : '');
  else if (a === 'got' && card) { card.mastered = true; card.mDate = today(); save(); render(); practice(); }
  else if (a === 'addauto') {
    const k = b.dataset.k;
    if (S.habits.some(h => h.auto === k)) alert('You already have this habit.');
    else { S.habits.push({ id: uid(), t: k === 'read' ? 'Read (log pages in Books)' : 'Learn a new word', start: today(), auto: k }); save(); render(); }
  }
  else if (b.id === 'send') ask();
});
document.addEventListener('change', ev => {
  const c = ev.target, a = c.dataset && c.dataset.a;
  if (c.id === 'lg-d') { rd = c.value || today(); render(); }
  if (c.id === 'wf') { wf = c.value; $('#wlist').innerHTML = wlist(); }
  if (a === 'item') { const e = S.events.find(x => x.id === c.dataset.e); if (e) { e.items[c.dataset.i].d = c.checked; save(); render(); } }
  if (a === 'hab') { const d = c.dataset.d, l = S.done[d] || (S.done[d] = []), i = l.indexOf(c.dataset.h); if (c.checked && i < 0) l.push(c.dataset.h); if (!c.checked && i >= 0) l.splice(i, 1); save(); render(); }
});
document.addEventListener('input', e => { if (e.target.id === 'wq') { wq = e.target.value; $('#wlist').innerHTML = wlist(); } });
$('#chatin').addEventListener('keydown', e => { if (e.key === 'Enter') ask(); });
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') $('#modal').hidden = true; });

try { const l = JSON.parse(localStorage.getItem('planner.v1') || 'null'); if (l) S = Object.assign(S, l); } catch (e) { }
render(); notify(); setInterval(() => { const t = (document.activeElement || {}).tagName; if (t !== 'INPUT' && t !== 'TEXTAREA' && t !== 'SELECT' && $('#modal').hidden) render(); notify(); }, 60000);
addMsg('a', 'Hi! Tell me what you want to plan, like a trip, a birthday, or a new routine, and I will help you organise it.');

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });


// Public, narrowly-scoped actions for Kairos AI. Mutations go through the same
// planner save/sync path as the normal interface; Heaven remains untouched.
window.KairosPlannerAPI = {
  getTasks(){ return Array.isArray(S.kairosTasks) ? S.kairosTasks : []; },
  createTask(input){
    const title=String(input.text||input.title||'').trim();
    if(!title)return {ok:false,error:'A task needs a title.'};
    if(!Array.isArray(S.kairosTasks))S.kairosTasks=[];
    const task={id:uid(),text:title.slice(0,240),done:false,createdAt:new Date().toISOString(),dueDate:/^\d{4}-\d{2}-\d{2}$/.test(input.due_date||'')?input.due_date:''};
    S.kairosTasks.unshift(task);save();render();return {ok:true,id:task.id,title:task.text};
  },
  toggleTask(id,done){
    if(!Array.isArray(S.kairosTasks))S.kairosTasks=[];
    const task=S.kairosTasks.find(x=>x.id===id);if(!task)return {ok:false};
    task.done=!!done;task.completedAt=task.done?new Date().toISOString():'';save();return {ok:true};
  },
  createEvent(input) {
    const title = String(input.title || '').trim();
    const date = /^\d{4}-\d{2}-\d{2}$/.test(input.date || '') ? input.date : today();
    if (!title) return { ok:false, error:'An event needs a title.' };
    const allowed = ['birthday','travel','bills','work','health','other'];
    const ev = {
      id: uid(), title:title.slice(0,120), cat:allowed.includes(input.cat) ? input.cat : 'other',
      date, end: input.end && input.end >= date && /^\d{4}-\d{2}-\d{2}$/.test(input.end) ? input.end : '',
      time: /^([01]\d|2[0-3]):[0-5]\d$/.test(input.time || '') ? input.time : '',
      repeat:'none', remind: input.remind === false ? -1 : 1,
      items: Array.isArray(input.items) ? input.items.slice(0,12).map(x=>({t:String(x).slice(0,120),d:false})) : [],
      plan: String(input.plan || '').slice(0,2000)
    };
    S.events.push(ev); sel=date; save(); render(); return {ok:true,id:ev.id,title:ev.title};
  },
  createHabit(input) {
    const title=String(input.title || '').trim();
    if(!title) return {ok:false,error:'A habit needs a title.'};
    const habit={id:uid(),t:title.slice(0,120),start:today()};
    S.habits.push(habit); save(); render(); return {ok:true,id:habit.id,title:habit.t};
  },
  createBook(input) {
    const title=String(input.title || '').trim();
    if(!title) return {ok:false,error:'A book needs a title.'};
    const book={id:uid(),title:title.slice(0,160),author:String(input.author||'').slice(0,120),mood:'literary',pages:0,status:'want',rating:0,started:'',finished:'',thoughts:'',notes:''};
    S.books.push(book); save(); render(); return {ok:true,id:book.id,title:book.title};
  },
  getBoardNotes(){ if(!Array.isArray(S.boardNotes))S.boardNotes=[]; return S.boardNotes; },
  getBoardConnections(){ if(!Array.isArray(S.boardConnections))S.boardConnections=[]; return S.boardConnections; },
  createBoardNote(input){
    if(!Array.isArray(S.boardNotes))S.boardNotes=[];
    const title=String(input.title||'').trim().slice(0,120),body=String(input.body||'').trim().slice(0,12000);
    if(!title&&!body&&!input.url)return {ok:false,error:'Add a title, note or link first.'};
    const note={id:uid(),type:input.type==='clip'?'clip':'note',title:title||(input.type==='clip'?'Clipped reference':'Untitled note'),body,url:String(input.url||'').trim().slice(0,1200),color:['yellow','blue','pink','green','violet'].includes(input.color)?input.color:'yellow',x:Number.isFinite(+input.x)?Math.max(1,Math.min(92,+input.x)):8+Math.random()*25,y:Number.isFinite(+input.y)?Math.max(1,Math.min(80,+input.y)):8+Math.random()*20,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
    S.boardNotes.unshift(note);save();return {ok:true,id:note.id};
  },
  updateBoardNote(id,patch){
    const note=this.getBoardNotes().find(n=>n.id===id);if(!note)return {ok:false,error:'Note not found.'};
    ['title','body','url','color','x','y'].forEach(k=>{if(Object.prototype.hasOwnProperty.call(patch,k)){if(k==='x'||k==='y')note[k]=Math.max(1,Math.min(92,Number(patch[k])||1));else if(k==='color'&&['yellow','blue','pink','green','violet'].includes(patch[k]))note[k]=patch[k];else if(k==='title')note[k]=String(patch[k]).slice(0,120);else if(k==='body')note[k]=String(patch[k]).slice(0,12000);else if(k==='url')note[k]=String(patch[k]).slice(0,1200);}});
    note.updatedAt=new Date().toISOString();save();return {ok:true};
  },
  deleteBoardNote(id){S.boardNotes=this.getBoardNotes().filter(n=>n.id!==id);S.boardConnections=this.getBoardConnections().filter(c=>c.a!==id&&c.b!==id);save();return {ok:true};},
  connectBoardNotes(a,b){if(!a||!b||a===b)return {ok:false};const links=this.getBoardConnections();const i=links.findIndex(c=>(c.a===a&&c.b===b)||(c.a===b&&c.b===a));if(i>=0)links.splice(i,1);else links.push({a,b,id:uid()});save();return {ok:true,connected:i<0};},
  createQuote(input){
    const quote=String(input.text || '').trim();
    if(!quote) return {ok:false,error:'A quote needs text.'};
    if(!Array.isArray(S.quotes)) S.quotes=[];
    const item={id:uid(),text:quote.slice(0,1200),author:String(input.author||'').slice(0,160),note:'',created:new Date().toISOString()};
    S.quotes.push(item); save(); render(); return {ok:true,id:item.id,title:'Quote saved'};
  },
  async askAI(prompt,context){
    if(!sb || !user) return {error:'Sign in to your Kairos planner account to use AI actions.'};
    const {data,error}=await sb.functions.invoke('kairos-ai',{body:{action:'chat',prompt,context}});
    if(error){
      let detail=error.message || 'Kairos AI is unavailable.';
      try{
        const response=error.context;
        if(response && typeof response.json==='function'){
          const body=await response.clone().json();
          if(body?.error)detail=body.error;
        }
      }catch(_){}
      return {error:detail,status:error.status||0};
    }
    return data || {error:'No response from Kairos AI.'};
  },
  refresh(){ render(); },
  snapshot(){ return {events:S.events,habits:S.habits,books:S.books.map(b=>({title:b.title,status:b.status})),words:S.words.length}; }
};
