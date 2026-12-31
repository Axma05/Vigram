/* Боты Vigram. VigFather создаёт ботов и выдаёт токены, программы ботов работают через API */
const B = {msgs: [], used: [], last: {}, father: null, cur: null, channel: null};
const bErr = e => /bot|schema cache|does not exist/.test(e.message) ? 'Сначала выполните stage15.sql в Supabase' : e.message;
const bAv = b => `<span class="av c${(b.id + 3) % 7}">${b.username === 'vigfather' ? '🎩' : '🤖'}</span>`;

async function botsLoad() {
  if (!me) return;
  const f = await db.from('bots').select('*').eq('username', 'vigfather');
  if (f.error) return;
  B.father = f.data[0];
  const m = await db.from('bot_msgs').select('*').eq('user_id', me.id).order('id', {ascending: false}).limit(200);
  B.last = {}; (m.data || []).forEach(x => B.last[x.bot_id] ||= x);
  const ids = Object.keys(B.last).map(Number);
  B.used = ids.length ? (await db.from('bots').select('*').in('id', ids)).data || [] : [];
  if (!B.channel) B.channel = db.channel('bots-' + me.id)
    .on('postgres_changes', {event: 'INSERT', schema: 'public', table: 'bot_msgs', filter: 'user_id=eq.' + me.id}, p => { if (S.bot === p.new.bot_id) botRefresh(); botsLoad(); })
    .subscribe();
  list();
}
function botsStop() {
  if (B.channel) db.removeChannel(B.channel);
  Object.assign(B, {msgs: [], used: [], last: {}, father: null, cur: null, channel: null}); S.bot = null;
}

function botList(el) {
  if (!el || S.tab !== 'chats' || S.archive) return;
  const q = S.q;
  const draw = rows => {
    el.querySelectorAll('[data-bot]').forEach(x => x.remove());
    if (!rows.length) return;
    el.querySelector('p.mut')?.remove();
    el.insertAdjacentHTML('beforeend', rows.map(b => `<button class="item ${S.bot === b.id ? 'on' : ''}" data-bot="${b.id}">${bAv(b)}<span class="grow"><div class="row"><b class="cut grow">${esc(b.name)}${seal('#2f9bf0', 'Бот')}</b></div><div class="cut mut">${esc(q || !B.last[b.id] ? '@' + b.username : B.last[b.id].body)}</div></span></button>`).join(''));
    el.querySelectorAll('[data-bot]').forEach(x => x.onclick = () => openBot(rows.find(b => b.id === +x.dataset.bot)));
  };
  if (!q) return draw(B.father ? [B.father, ...B.used.filter(b => b.id !== B.father.id)] : B.used);
  db.from('bots').select('*').ilike('username', q.replace(/_/g, '\\_') + '%').limit(10).then(r => { if (S.q === q) draw(r.data || []); });
}
function openBot(b) {
  closeModal(); stopRecord(false);
  S.peer = S.group = null; S.bot = b.id; B.cur = b; B.msgs = [];
  chat(); list(); botRefresh();
}
async function botRefresh() {
  const id = S.bot; if (!id) return;
  const {data, error} = await db.from('bot_msgs').select('*').eq('bot_id', id).eq('user_id', me.id).order('id', {ascending: false}).limit(100);
  if (error) return toast(bErr(error));
  if (S.bot === id) { B.msgs = data.reverse(); botFeed(); }
}
function botChat() {
  const el = $('.chat'), b = B.cur;
  $('.app').classList.add('open');
  el.innerHTML = `<div class="bar"><button class="back" aria-label="Назад">←</button><div class="row grow">${bAv(b)}<span class="grow"><b>${esc(b.name)}${seal('#2f9bf0', 'Бот')}</b><div class="mut">бот · @${esc(b.username)}</div></span></div><button type="button" class="ib clear" aria-label="Очистить">🗑</button></div>
    <div class="feed"></div><div class="cmds">${(b.username === 'vigfather' ? ['/newbot', '/mybots', '/help', '/cancel'] : ['/start', '/help']).map(c => `<button type="button">${c}</button>`).join('')}</div><form class="compose botform"><div class="pill"><textarea rows="1" maxlength="4000" placeholder="Сообщение"></textarea></div><button class="btn send" aria-label="Отправить">${IC.plane}</button></form>`;
  el.querySelector('.back').onclick = () => { S.bot = null; chat(); list(); };
  el.querySelector('.clear').onclick = async () => { if (!confirm('Очистить переписку с ботом?')) return; await db.from('bot_msgs').delete().eq('bot_id', b.id).eq('user_id', me.id); B.msgs = []; botFeed(); botsLoad(); };
  el.querySelectorAll('.cmds button').forEach(x => x.onclick = () => botSend(x.textContent));
  const box = $('textarea');
  $('form').onsubmit = e => { e.preventDefault(); const t = box.value.trim(); if (t) { box.value = ''; botSend(t); } };
  box.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(pointer: fine)').matches) { e.preventDefault(); $('form').requestSubmit(); } };
  botFeed();
}
function botFeed() {
  const el = $('.feed'); if (!el || !S.bot) return;
  el.innerHTML = B.msgs.map((m, i) => `<div role="button" tabindex="0" class="msg end ${m.mine ? 'out' : ''}" data-i="${i}"><span>${esc(m.body)}</span><span class="meta">${hm(m.created_at)}</span></div>`).join('') || '<div class="center-text"><button type="button" class="btn start">Запустить бота</button></div>';
  el.querySelector('.start')?.addEventListener('click', () => botSend('/start'));
  el.querySelectorAll('.msg').forEach(x => x.onclick = () => {
    const text = B.msgs[+x.dataset.i].body, token = /\d+:[a-f0-9]{32}/.exec(text)?.[0];
    navigator.clipboard?.writeText(token || text).then(() => toast(token ? 'Токен скопирован' : 'Скопировано')).catch(() => {});
  });
  el.scrollTop = el.scrollHeight;
}
let botBusy = false;
async function botSend(text) {
  if (botBusy) return;
  botBusy = true;
  const {error} = await db.rpc('bot_say', {b: S.bot, txt: text});
  botBusy = false;
  if (error) return toast(bErr(error));
  await botRefresh(); botsLoad();
}
