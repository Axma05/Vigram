'use strict';
const root = document.getElementById('root');
const cfg = window.VIGRAM_CONFIG || {};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = s => root.querySelector(s);
const hm = t => new Date(t).toLocaleTimeString('ru-RU', {hour:'2-digit', minute:'2-digit'});
let db, me = null, channel = null, mode = 'in';
let S = {msgs: [], people: {}, peer: null, q: '', found: [], reply: null, edit: null, sel: null};

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});

if (!cfg.url || !cfg.key) screen('Осталось подключить сервер', 'Откройте файл config.js и вставьте адрес и публичный ключ проекта Supabase. Инструкция в README.txt.');
else if (!window.supabase) screen('Нет соединения', 'Не удалось загрузить библиотеку. Проверьте интернет и обновите страницу.');
else {
  db = window.supabase.createClient(cfg.url, cfg.key);
  db.auth.onAuthStateChange((_e, session) => setTimeout(() => {
    const u = session?.user || null;
    if (u?.id === me?.id && (u || root.querySelector('form'))) return;
    me = u; u ? start() : stop();
  }, 0));
}
function screen(title, text) { root.innerHTML = `<div class="center"><div class="card"><img src="icon-192.png" alt=""><h2>${title}</h2><p>${text}</p></div></div>`; }

/* ---------- registration and sign-in ---------- */
function auth() {
  const up = mode === 'up';
  root.innerHTML = `<div class="center"><form class="card"><img src="icon-192.png" alt=""><h2>${up ? 'Регистрация' : 'Вход в Vigram'}</h2>
    ${up ? '<input name="name" placeholder="Имя" maxlength="50" required><input name="username" placeholder="Логин: латиница, цифры, _" pattern="[A-Za-z0-9_]{3,20}" autocapitalize="off" required>' : ''}
    <input name="email" type="email" placeholder="Email" autocomplete="email" required>
    <input name="password" type="password" placeholder="Пароль, от 8 символов" minlength="8" autocomplete="${up ? 'new-password' : 'current-password'}" required>
    <div class="err"></div><button class="btn">${up ? 'Создать аккаунт' : 'Войти'}</button>
    <button type="button" class="link">${up ? 'У меня уже есть аккаунт' : 'Зарегистрироваться'}</button></form></div>`;
  $('.link').onclick = () => { mode = up ? 'in' : 'up'; auth(); };
  $('form').onsubmit = async e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target)), err = $('.err'), btn = $('.btn');
    btn.disabled = true; err.textContent = '';
    const res = up
      ? await db.auth.signUp({email: f.email, password: f.password, options: {data: {name: f.name.trim(), username: f.username.toLowerCase()}}})
      : await db.auth.signInWithPassword({email: f.email, password: f.password});
    btn.disabled = false;
    if (res.error) err.textContent = /database error/i.test(res.error.message) ? 'Такой логин уже занят' : /invalid login/i.test(res.error.message) ? 'Неверный email или пароль' : res.error.message;
    else if (up && !res.data.session) err.textContent = 'Проверьте почту и подтвердите адрес, потом войдите';
  };
}
function stop() {
  if (channel) db.removeChannel(channel);
  channel = null; S = {msgs: [], people: {}, peer: null, q: '', found: [], reply: null, edit: null, sel: null};
  auth();
}

/* ---------- data ---------- */
async function start() {
  root.innerHTML = `<div class="app"><aside class="side">
    <div class="bar"><input id="search" placeholder="Найти по логину"><button id="out" class="link">Выйти</button></div>
    <div class="mut" id="who" style="padding:6px 12px"></div><div class="list"></div></aside><section class="chat"></section></div>`;
  $('#out').onclick = () => db.auth.signOut();
  $('#search').oninput = e => search(e.target.value);
  channel = db.channel('msgs-' + me.id)
    .on('postgres_changes', {event: '*', schema: 'public', table: 'messages'}, onChange)
    .subscribe(status => { if (status === 'SUBSCRIBED') load(); });
  chat(); await load();
}
async function people(ids) {
  const need = [...new Set(ids)].filter(id => !S.people[id]);
  if (!need.length) return;
  const {data} = await db.from('profiles').select('*').in('id', need);
  (data || []).forEach(p => S.people[p.id] = p);
}
const peerOf = m => m.sender === me.id ? m.recipient : m.sender;
async function load() {
  const {data, error} = await db.from('messages').select('*').order('id', {ascending: false}).limit(1000);
  if (error) return fail(error);
  S.msgs = data.reverse();
  await people([me.id, ...S.msgs.map(peerOf)]);
  const who = S.people[me.id];
  if (who && $('#who')) $('#who').textContent = `Вы: ${who.name} · @${who.username}`;
  list(); feed();
}
async function onChange(p) {
  if (!me) return;
  if (p.eventType === 'DELETE') S.msgs = S.msgs.filter(m => m.id !== p.old.id);
  else {
    await people([peerOf(p.new)]);
    upsert(p.new);
  }
  list(); feed();
}
function upsert(row) {
  const i = S.msgs.findIndex(m => m.id === row.id);
  i < 0 ? S.msgs.push(row) : S.msgs[i] = row;
  S.msgs.sort((a, b) => a.id - b.id);
}
let searchNo = 0;
async function search(q) {
  S.q = q.trim().replace(/^@/, '').toLowerCase().replace(/[^a-z0-9_]/g, '');
  const n = ++searchNo;
  if (!S.q) { S.found = []; return list(); }
  const {data} = await db.from('profiles').select('*').ilike('username', S.q.replace(/_/g, '\\_') + '%').neq('id', me.id).limit(20);
  if (n !== searchNo) return;
  S.found = data || []; S.found.forEach(p => S.people[p.id] = p); list();
}
const fail = e => alert('Ошибка: ' + e.message);

/* ---------- interface ---------- */
function list() {
  const el = $('.list'); if (!el) return;
  const last = {}; S.msgs.forEach(m => last[peerOf(m)] = m);
  const ids = S.q ? S.found.map(p => p.id) : Object.keys(last).sort((a, b) => last[b].id - last[a].id);
  el.innerHTML = ids.map(id => {
    const p = S.people[id]; if (!p) return '';
    const unread = S.msgs.filter(m => m.sender === id && m.recipient === me.id && !m.read_at).length;
    return `<button class="item ${S.peer === id ? 'on' : ''}" data-id="${esc(id)}"><span class="av">${esc(p.name[0].toUpperCase())}</span>
      <span class="grow"><div class="cut"><b>${esc(p.name)}</b></div><div class="cut mut">${esc(S.q ? '@' + p.username : last[id]?.body)}</div></span>${unread ? `<span class="badge">${unread}</span>` : ''}</button>`;
  }).join('') || `<p class="mut" style="text-align:center;padding:16px">${S.q ? 'Никого не найдено' : 'Чатов пока нет. Найдите друга по логину.'}</p>`;
  el.querySelectorAll('.item').forEach(b => b.onclick = () => { S.peer = b.dataset.id; S.reply = S.edit = S.sel = null; chat(); list(); });
}
function chat() {
  const el = $('.chat'), p = S.people[S.peer];
  $('.app').classList.toggle('open', !!p);
  if (!p) { el.innerHTML = '<div class="center mut">Выберите чат</div>'; return; }
  el.innerHTML = `<div class="bar"><button class="back" aria-label="Назад">←</button><span class="av">${esc(p.name[0].toUpperCase())}</span><div class="grow"><b>${esc(p.name)}</b><div class="mut">@${esc(p.username)}</div></div></div>
    <div class="feed"></div><div id="extra"></div><form class="compose"><textarea rows="1" maxlength="4000" placeholder="Сообщение"></textarea><button class="btn">➤</button></form>`;
  $('.back').onclick = () => { S.peer = null; chat(); list(); };
  $('form').onsubmit = send;
  $('textarea').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('form').requestSubmit(); } };
  feed(true);
}
function feed(down) {
  const el = $('.feed'); if (!el || !S.peer) return;
  const stick = down || el.scrollHeight - el.scrollTop - el.clientHeight < 100;
  const msgs = S.msgs.filter(m => peerOf(m) === S.peer);
  el.innerHTML = msgs.map(m => {
    const out = m.sender === me.id, q = m.reply_to && msgs.find(x => x.id === m.reply_to);
    return `<button class="msg ${out ? 'out' : ''}" data-id="${m.id}">${q ? `<span class="quote cut">${esc(q.body.slice(0, 80))}</span>` : ''}${esc(m.body)}<span class="meta">${m.edited_at ? 'изменено ' : ''}${hm(m.created_at)}${out ? (m.read_at ? ' ✓✓' : ' ✓') : ''}</span></button>`;
  }).join('');
  el.querySelectorAll('.msg').forEach(b => b.onclick = () => { S.sel = +b.dataset.id; extra(); });
  if (stick) el.scrollTop = el.scrollHeight;
  if (!document.hidden && msgs.some(m => m.recipient === me.id && !m.read_at)) db.rpc('mark_read', {peer: S.peer}).then(({error}) => {
    if (error) return;
    msgs.forEach(m => { if (m.recipient === me.id) m.read_at ||= new Date().toISOString(); }); list();
  });
}
function extra() {
  const el = $('#extra'), m = S.msgs.find(x => x.id === (S.sel || S.edit || S.reply));
  if (!m) { el.innerHTML = ''; return; }
  const out = m.sender === me.id;
  el.innerHTML = S.sel
    ? `<div class="menu"><button data-a="reply">Ответить</button><button data-a="copy">Копировать</button>${out ? '<button data-a="edit">Изменить</button><button data-a="del" style="color:#e53935">Удалить</button>' : ''}<button data-a="close">Закрыть</button></div>`
    : `<div class="ctx"><div class="grow cut mut">${S.edit ? 'Редактирование' : 'Ответ'}: ${esc(m.body)}</div><button data-a="close">✕</button></div>`;
  el.querySelectorAll('button').forEach(b => b.onclick = async () => {
    const a = b.dataset.a;
    if (a === 'del') {
      if (!confirm('Удалить сообщение у обоих?')) return;
      const {error} = await db.from('messages').delete().eq('id', m.id);
      if (error) return fail(error);
      S.msgs = S.msgs.filter(x => x.id !== m.id); feed(); list();
    }
    if (a === 'copy') navigator.clipboard?.writeText(m.body).catch(() => {});
    if (a === 'close' && S.edit) $('textarea').value = '';
    S.sel = S.edit = S.reply = null;
    if (a === 'reply') S.reply = m.id;
    if (a === 'edit') { S.edit = m.id; $('textarea').value = m.body; }
    extra(); if (a === 'reply' || a === 'edit') $('textarea').focus();
  });
}
let sending = false;
async function send(e) {
  e.preventDefault();
  const box = $('textarea'), body = box.value.trim(), peer = S.peer;
  if (!body || sending) return;
  sending = true;
  const q = S.edit
    ? db.from('messages').update({body}).eq('id', S.edit)
    : db.from('messages').insert({recipient: peer, body, reply_to: S.reply});
  const {data, error} = await q.select().single();
  sending = false;
  if (error) return fail(error);
  upsert(data);
  if (S.peer === peer) { box.value = ''; S.edit = S.reply = S.sel = null; extra(); feed(true); }
  if (S.q) { S.q = ''; $('#search').value = ''; }
  list();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && me) load(); });

// Нажатие по полю или рядом с ним ставит курсор и открывает клавиатуру
document.addEventListener('click', e => {
  if (e.target.closest('button')) return;
  const field = e.target.closest('input, textarea') || e.target.closest('.compose')?.querySelector('textarea');
  field?.focus();
});
