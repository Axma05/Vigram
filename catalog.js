/* каталог ботов, чат-менеджер «Вига», уведомления при закрытом приложении */
const kErr = e => /schema cache|does not exist|Could not find|bot_catalog|set_group_bot|push_save/.test(e.message) ? 'Сначала выполните stage24.sql в Supabase' : e.message;
const row_ = (k, icon, name, value) => `<button type="button" class="urow" data-k="${k}">${vi(V[icon])}<span class="grow">${name}</span><span class="val">${value || ''}</span></button>`;

/* ---------- каталог ---------- */
async function catalogWindow() {
  const {data, error} = await db.rpc('bot_catalog');
  if (error) return toast(kErr(error));
  const el = page('Каталог ботов', `<div class="ucardx pad2"><div class="row"><span class="av c2">${vi(V.bot)}</span><span class="grow"><b>Вига</b><div class="mut">Чат-менеджер для групп: модерация, репутация, браки, РП, игры</div></span></div><div class="row"><button type="button" class="btn grow" data-add>Добавить в группу</button><button type="button" class="btn soft grow" data-help>Команды</button></div></div>
    <input id="bq" placeholder="Поиск ботов"><div id="bl">${data.map(b => `<div class="ucardx pad2 bcard" data-find="${esc((b.name + ' ' + b.username).toLowerCase())}"><div class="row">${bAv(b)}<span class="grow"><b>${esc(b.name)}</b><div class="mut">@${esc(b.username)} · пользователей: ${b.users}</div></span></div>${b.about ? `<div>${esc(b.about)}</div>` : ''}<div class="row"><button type="button" class="btn grow" data-open="${b.id}">Открыть</button>${b.mine ? `<button type="button" class="btn soft grow" data-about="${b.id}">Описание</button>` : ''}</div></div>`).join('')}</div>`);
  el.querySelector('#bq').oninput = e => { const q = e.target.value.toLowerCase(); el.querySelectorAll('.bcard').forEach(x => x.hidden = !x.dataset.find.includes(q)); };
  el.querySelectorAll('[data-open]').forEach(x => x.onclick = () => openBot(data.find(b => b.id === +x.dataset.open)));
  el.querySelectorAll('[data-about]').forEach(x => x.onclick = async () => {
    const b = data.find(v => v.id === +x.dataset.about), txt = prompt('Что умеет ваш бот?', b.about || ''); if (txt === null) return;
    const r = await db.rpc('set_bot_about', {b: b.id, txt}); if (r.error) return toast(kErr(r.error)); catalogWindow();
  });
  el.querySelector('[data-help]').onclick = vigaHelp;
  el.querySelector('[data-add]').onclick = () => {
    const mine = G.chats.filter(c => c.kind === 'group' && gBoss(c.id));
    const m = sheet('В какую группу?', `<div class="group">${mine.map(c => `<button class="set" data-g="${c.id}">${esc(c.title)}${c.bot_on ? ' ✓' : ''}</button>`).join('') || '<p class="mut">Сначала создайте группу</p>'}</div>`);
    m.querySelectorAll('[data-g]').forEach(b => b.onclick = async () => {
      const r = await db.rpc('set_group_bot', {c: +b.dataset.g, enabled: true}); if (r.error) return toast(kErr(r.error));
      await groupsLoad(); closeModal(); openGroup(+b.dataset.g); toast('Вига добавлена. Напишите «помощь»');
    });
  };
}
const vigaHelp = () => sheet('Команды Виги', `<div class="group pad">${[
  ['Админам (ответом на сообщение или с @имя)', 'варн · снять варн · мут 10 мин · размут · бан · разбан · кик · награда Текст'],
  ['Админам, текст с новой строки', '+правила · +приветствие'],
  ['Информация', 'правила · кто админ · варны · муты · банлист · кто я · кто ты'],
  ['Ник и репутация', '+ник Имя · -ник · +реп · -реп · реп топ'],
  ['Статистика', 'стата · стата сутки · стата неделя · топ · моя стата'],
  ['Браки и награды', 'брак · брак да · брак нет · развод · браки · награды'],
  ['РП (ответом)', 'обнять · поцеловать · погладить · пожать руку · дать пять · ударить · укусить'],
  ['Игры', 'ферма · мешок · монетка · кубик · рандом 1 100 · инфа Текст · кто Текст · выбери А или Б · шипперим']].map(([a, b]) => `<div class="cap">${a}</div><p>${b}</p>`).join('')}</div>`);

const kInfo = groupInfo;
groupInfo = async id => {
  await kInfo(id);
  const c = gById(id), head = document.querySelector('#modal .uhead');
  if (!c || c.kind !== 'group' || !head) return;
  const boss = gBoss(id); if (!boss && !c.bot_on) return;
  const card = document.createElement('div'); card.className = 'ucardx';
  card.innerHTML = (boss ? row_('viga', 'bot', 'Чат-менеджер «Вига»', c.bot_on ? 'Вкл.' : 'Выкл.') : '') + row_('cmd', 'help', 'Команды Виги');
  head.parentElement.append(card);
  const tabs = head.parentElement.querySelector('.media-tabs'); if (tabs) tabs.before(card);
  card.querySelector('[data-k=cmd]').onclick = vigaHelp;
  card.querySelector('[data-k=viga]')?.addEventListener('click', async () => {
    const r = await db.rpc('set_group_bot', {c: id, enabled: !c.bot_on}); if (r.error) return toast(kErr(r.error));
    await groupsLoad(); groupInfo(id);
  });
};

/* ответы Виги выглядят как сообщения бота, а не того, кто вызвал команду */
const kFeed = groupFeed;
groupFeed = down => {
  kFeed(down);
  const feed = $('.feed'); if (!feed) return;
  for (const m of G.posts) {
    if (!m.bot) continue;
    const x = feed.querySelector(`.msg[data-id="${m.id}"]`); if (!x) continue;
    x.classList.remove('out'); x.classList.add('botmsg');
    x.querySelector('.author')?.remove();
    x.insertAdjacentHTML('afterbegin', `<b class="author">${esc(m.bot)} <span class="mut">бот</span></b>`);
  }
};

/* ---------- уведомления ---------- */
const pushOk = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const pushSub = async () => pushOk() ? (await (await navigator.serviceWorker.ready).pushManager.getSubscription()) : null;
const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0));
async function pushSync(sub) {
  const j = sub.toJSON();
  return db.rpc('push_save', {ep: sub.endpoint, key1: j.keys.p256dh, key2: j.keys.auth, mute: [...chatSet('mute'), ...chatSet('gmute')].map(String), hidden: flag('hidepush')});
}
async function pushEnable() {
  if (!pushOk()) return toast('Этот телефон или браузер не поддерживает уведомления');
  if (await Notification.requestPermission() !== 'granted') return toast('Разрешите уведомления в настройках телефона');
  const r = await db.functions.invoke('push', {body: {init: true}});
  if (r.error || !r.data?.key) return toast('Сначала создайте функцию push в Supabase');
  let sub;
  try {
    const reg = await navigator.serviceWorker.ready;
    sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: bytes(r.data.key)});
  } catch (e) { return toast('Не удалось подписаться: ' + e.message); }
  const s = await pushSync(sub);
  if (s.error) return toast(kErr(s.error));
  store('vigram.push', '1'); store('vigram.notify', '1'); toast('Уведомления включены'); pushWindow();
}
async function pushDisable() {
  const sub = await pushSub();
  if (sub) { await db.rpc('push_remove', {ep: sub.endpoint}); await sub.unsubscribe(); }
  store('vigram.push', '0');
}
async function pushWindow() {
  const on = flag('push') && !!(await pushSub().catch(() => null));
  const el = page('Уведомления', `<div class="ucardx">${sw_('pu', 'Когда приложение закрыто', on)}${sw_('ph', 'Скрывать текст сообщений', flag('hidepush'))}</div><p class="hint">Чаты с выключенным звуком уведомлений не присылают. На некоторых телефонах нужно ещё разрешить приложению работу в фоне.</p>`);
  el.querySelector('#pu').onchange = async e => { if (e.target.checked) await pushEnable(); else { await pushDisable(); toast('Выключено'); } const x = el.querySelector('#pu'); if (x) x.checked = flag('push'); };
  el.querySelector('#ph').onchange = async e => { store('vigram.hidepush', e.target.checked ? '1' : '0'); const sub = await pushSub(); if (sub && flag('push')) pushSync(sub); };
}
const refreshPush = async () => { if (me && flag('push')) { const sub = await pushSub().catch(() => null); if (sub) pushSync(sub); } };
document.addEventListener('visibilitychange', refreshPush);
const pBoot = setInterval(() => { if (me) { clearInterval(pBoot); refreshPush(); } }, 1500);
const kWait = setInterval(() => {
  if (typeof db === 'undefined' || !db?.auth) return;
  clearInterval(kWait);
  const out = db.auth.signOut.bind(db.auth);
  db.auth.signOut = async o => { if (!o || o.scope !== 'others') await pushDisable().catch(() => {}); return out(o); };
}, 500);

const kView = view;
view = () => {
  kView();
  const host = $('.view .scroll') || $('.view .list');
  if (S.tab !== 'settings' || !host || !me) return;
  const card = document.createElement('div'); card.className = 'ucardx kset';
  card.innerHTML = row_('cat', 'bot', 'Каталог ботов') + row_('push', 'bell', 'Уведомления при закрытом приложении');
  const first = host.querySelector('.group'); first ? first.before(card) : host.append(card);
  card.querySelector('[data-k=cat]').onclick = catalogWindow;
  card.querySelector('[data-k=push]').onclick = pushWindow;
};
