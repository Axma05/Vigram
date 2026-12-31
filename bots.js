/* Боты: команды и ответы. Ответ считает сервер (bot_say), своего сервера боту не нужно */
const B = {list: [], msgs: [], cmds: [], used: [], last: {}};
const bErr = e => /bot|schema cache|does not exist/.test(e.message) && !/duplicate|violates|row-level/.test(e.message) ? 'Сначала выполните stage14.sql в Supabase'
  : /duplicate/.test(e.message) ? 'Такое имя или команда уже есть' : /username_check/.test(e.message) ? 'Имя: латиница и цифры, в конце bot' : /row-level/.test(e.message) ? 'Нельзя: не больше 5 ботов' : e.message;
const bAv = (b, big) => `<span class="av c${(b.id + 3) % 7} ${big ? 'lg' : ''}">🤖</span>`;

async function botsLoad() {
  if (!me) return;
  const m = await db.from('bot_msgs').select('*').eq('user_id', me.id).order('id', {ascending: false}).limit(200);
  if (m.error) return;
  B.last = {}; (m.data || []).forEach(x => B.last[x.bot_id] ||= x);
  const ids = Object.keys(B.last).map(Number);
  B.used = ids.length ? (await db.from('bots').select('*').in('id', ids)).data || [] : [];
  list();
}
function botsStop() { Object.assign(B, {list: [], msgs: [], cmds: [], used: [], last: {}}); S.bot = null; }

/* боты в списке чатов и в поиске */
function botList(el) {
  if (!el || S.tab !== 'chats' || S.archive) return;
  const q = S.q;
  const draw = rows => {
    el.querySelectorAll('[data-bot]').forEach(x => x.remove());
    if (!rows.length) return;
    el.querySelector('p.mut')?.remove();
    el.insertAdjacentHTML('beforeend', rows.map(b => `<button class="item ${S.bot === b.id ? 'on' : ''}" data-bot="${b.id}">${bAv(b)}<span class="grow"><div class="row"><b class="cut grow">${esc(b.name)}</b><span class="mut">бот</span></div><div class="cut mut">${esc(q ? '@' + b.username : B.last[b.id]?.body || '')}</div></span></button>`).join(''));
    el.querySelectorAll('[data-bot]').forEach(x => x.onclick = () => openBot(rows.find(b => b.id === +x.dataset.bot)));
  };
  if (!q) return draw(B.used);
  db.from('bots').select('*').ilike('username', q.replace(/_/g, '\\_') + '%').limit(10).then(r => { if (S.q === q) draw(r.data || []); });
}
async function openBot(b) {
  closeModal(); stopRecord(false);
  S.peer = S.group = null; S.bot = b.id; B.cur = b; B.msgs = []; B.cmds = [];
  chat(); list();
  const [m, c] = await Promise.all([
    db.from('bot_msgs').select('*').eq('bot_id', b.id).eq('user_id', me.id).order('id', {ascending: false}).limit(100),
    db.from('bot_commands').select('*').eq('bot_id', b.id)]);
  if (m.error || S.bot !== b.id) return;
  B.msgs = m.data.reverse(); B.cmds = (c.data || []).map(x => x.command).sort();
  botFeed();
}
function botChat() {
  const el = $('.chat'), b = B.cur;
  $('.app').classList.add('open');
  el.innerHTML = `<div class="bar"><button class="back" aria-label="Назад">←</button><div class="row grow">${bAv(b)}<span class="grow"><b>${esc(b.name)}</b><div class="mut">бот · @${esc(b.username)}</div></span></div><button type="button" class="ib clear" aria-label="Очистить">🗑</button></div>
    <div class="feed"></div><div class="cmds"></div><form class="compose botform"><div class="pill"><textarea rows="1" maxlength="1000" placeholder="Сообщение или /команда"></textarea></div><button class="btn send" aria-label="Отправить">${IC.plane}</button></form>`;
  el.querySelector('.back').onclick = () => { S.bot = null; chat(); list(); };
  el.querySelector('.clear').onclick = async () => { if (!confirm('Очистить переписку с ботом?')) return; await db.from('bot_msgs').delete().eq('bot_id', b.id).eq('user_id', me.id); B.msgs = []; botFeed(); botsLoad(); };
  const box = $('textarea');
  $('form').onsubmit = e => { e.preventDefault(); const t = box.value.trim(); if (t) { box.value = ''; botSend(t); } };
  box.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(pointer: fine)').matches) { e.preventDefault(); $('form').requestSubmit(); } };
  botFeed();
}
function botFeed() {
  const el = $('.feed'); if (!el || !S.bot) return;
  el.innerHTML = B.msgs.map(m => `<div class="msg end ${m.mine ? 'out' : ''}"><span>${esc(m.body)}</span><span class="meta">${hm(m.created_at)}</span></div>`).join('') || '<div class="center-text"><button type="button" class="btn start">Запустить бота</button></div>';
  el.querySelector('.start')?.addEventListener('click', () => botSend('/start'));
  el.scrollTop = el.scrollHeight;
  const bar = $('.cmds');
  bar.innerHTML = ['/help', ...B.cmds.filter(c => c !== '/help')].map(c => `<button type="button">${esc(c)}</button>`).join('');
  bar.querySelectorAll('button').forEach(x => x.onclick = () => botSend(x.textContent));
}
async function botSend(text) {
  const id = S.bot;
  const {error} = await db.rpc('bot_say', {b: id, txt: text});
  if (error) return toast(bErr(error));
  const m = await db.from('bot_msgs').select('*').eq('bot_id', id).eq('user_id', me.id).order('id', {ascending: false}).limit(100);
  if (S.bot === id && !m.error) { B.msgs = m.data.reverse(); botFeed(); }
  botsLoad();
}

/* конструктор ботов */
async function botsWindow() {
  const {data, error} = await db.from('bots').select('*').eq('owner', me.id);
  if (error) return toast(bErr(error));
  const el = modal('Боты', `<p class="mut center-text">Свой бот отвечает на команды. Найдите VigBot в поиске: @vigbot</p>
    <div class="group">${data.map(b => `<button type="button" class="item" data-e="${b.id}">${bAv(b)}<span class="grow"><b>${esc(b.name)}</b><div class="mut">@${esc(b.username)}</div></span></button>`).join('') || '<p class="mut center-text">Своих ботов пока нет</p>'}</div>
    <div class="cap">Новый бот</div><input id="bn" maxlength="40" placeholder="Название"><input id="bu" maxlength="32" autocapitalize="off" placeholder="Имя: например shop_bot"><button type="button" class="btn" id="bmake">Создать бота</button>`);
  el.querySelectorAll('[data-e]').forEach(x => x.onclick = () => botEdit(data.find(b => b.id === +x.dataset.e)));
  el.querySelector('#bmake').onclick = async () => {
    const name = el.querySelector('#bn').value.trim(), username = el.querySelector('#bu').value.trim().replace(/^@/, '').toLowerCase();
    if (!name || !username) return toast('Заполните название и имя');
    const r = await db.from('bots').insert({name, username});
    if (r.error) return toast(bErr(r.error));
    botsWindow();
  };
}
async function botEdit(b) {
  const {data, error} = await db.from('bot_commands').select('*').eq('bot_id', b.id);
  if (error) return toast(bErr(error));
  const el = modal(b.name, `<div class="cap">Приветствие (на /start)</div><textarea id="bg" rows="3" maxlength="1000">${esc(b.greeting)}</textarea><button type="button" class="btn soft" id="bsave">Сохранить приветствие</button>
    <div class="cap">Команды</div><div class="group">${data.map(c => `<button type="button" class="set" data-c="${esc(c.command)}"><span class="grow cut"><b>${esc(c.command)}</b><div class="mut cut">${esc(c.reply)}</div></span><span class="mut">✕</span></button>`).join('') || '<p class="mut center-text">Команд нет</p>'}</div>
    <input id="bc" maxlength="32" autocapitalize="off" placeholder="/цена или слово"><textarea id="br" rows="3" maxlength="1000" placeholder="Что ответит бот"></textarea>
    <div class="mut">Можно вставлять: {name} {time} {date} {dice} {coin} {random:да|нет}</div>
    <button type="button" class="btn" id="badd">Добавить команду</button><button type="button" class="btn soft" id="bopen">Открыть бота</button><button type="button" class="link red" id="bdel">Удалить бота</button>`);
  const q = s => el.querySelector(s);
  q('#bsave').onclick = async () => { const r = await db.from('bots').update({greeting: q('#bg').value.trim()}).eq('id', b.id); if (r.error) return toast(bErr(r.error)); b.greeting = q('#bg').value.trim(); toast('Сохранено'); };
  q('#badd').onclick = async () => {
    const command = q('#bc').value.trim().toLowerCase(), reply = q('#br').value.trim();
    if (!command || !reply) return toast('Заполните команду и ответ');
    const r = await db.from('bot_commands').insert({bot_id: b.id, command, reply});
    if (r.error) return toast(bErr(r.error));
    botEdit(b);
  };
  el.querySelectorAll('[data-c]').forEach(x => x.onclick = async () => { if (!confirm('Удалить команду ' + x.dataset.c + '?')) return; await db.from('bot_commands').delete().eq('bot_id', b.id).eq('command', x.dataset.c); botEdit(b); });
  q('#bopen').onclick = () => openBot(b);
  q('#bdel').onclick = async () => { if (!confirm('Удалить бота?')) return; await db.from('bots').delete().eq('id', b.id); botsWindow(); botsLoad(); };
}
