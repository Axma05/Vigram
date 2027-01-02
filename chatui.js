/* профиль и настройки групп/каналов, выдача звёзд владельцем */
const cErr = e => /schema cache|does not exist|Could not find/.test(e.message) ? 'Сначала выполните stage20.sql в Supabase' : gErr(e);
const DENY = [['image', 'Фото'], ['video', 'Видео'], ['file', 'Файлов'], ['voice', 'Голосовых сообщений'], ['circle', 'Видеосообщений'], ['sticker', 'Стикеров'], ['poll', 'Опросов']];
const SLOW = [[0, 'Нет'], [5, '5 сек'], [10, '10 сек'], [30, '30 сек'], [60, '1 мин'], [300, '5 мин'], [900, '15 мин'], [3600, '1 ч']];
const uRow = (k, icon, name, value = '', red = false) => `<button type="button" class="urow ${red ? 'red' : ''}" data-k="${k}">${vi(V[icon])}<span class="grow">${name}</span><span class="val">${value}</span></button>`;
const sw_ = (id, name, on, extra_ = '') => `<label class="urow"><span class="grow">${name}${extra_}</span><input type="checkbox" class="tg" id="${id}" ${on ? 'checked' : ''}></label>`;
const onK = (el, map) => el.querySelectorAll('[data-k]').forEach(b => b.onclick = e => map[b.dataset.k]?.(b, e));
const page = (head, html, save) => {
  const el = modal(head, html); el.classList.add('upage');
  if (save) { document.querySelector('#modal .bar').insertAdjacentHTML('beforeend', '<button type="button" class="save">Сохранить</button>'); el.closest('#modal').querySelector('.save').onclick = save; }
  return el;
};
const count = (n, group) => {
  const f = group ? ['участник', 'участника', 'участников'] : ['подписчик', 'подписчика', 'подписчиков'];
  return `${n} ${f[n % 10 === 1 && n % 100 !== 11 ? 0 : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 1 : 2]}`;
};
const membersOf = async id => {
  const {data, error} = await db.from('members').select('*').eq('chat_id', id);
  if (error) { toast(gErr(error)); return null; }
  await people(data.map(x => x.user_id));
  ROLES[id] = Object.fromEntries(data.map(x => [x.user_id, x.role]));
  return data.sort((a, b) => ['owner', 'admin', 'member'].indexOf(a.role) - ['owner', 'admin', 'member'].indexOf(b.role));
};
const memberRow = (x, id) => `<button type="button" class="item" data-u="${esc(x.user_id)}">${avatar(S.people[x.user_id])}<span class="grow cut"><b>${esc(S.people[x.user_id].name)}</b></span>${roleTag(ROLES[id]?.[x.user_id])}</button>`;
const cAct = async (fn, args, then) => { const {error} = await db.rpc(fn, args); if (error) return toast(cErr(error)); then(); };

function memberMenu(id, x, back) {
  if (x.user_id === me.id) return;
  const mine = G.roles[id], can = x.role !== 'owner' && (mine === 'owner' || (mine === 'admin' && x.role === 'member'));
  const m = sheet(S.people[x.user_id].name, `<div class="group"><button class="set" data-k="open">Профиль</button>${mine === 'owner' ? `<button class="set" data-k="role">${x.role === 'admin' ? 'Снять администратора' : 'Сделать администратором'}</button>` : ''}${can ? '<button class="set" data-k="del">Удалить</button><button class="set red" data-k="ban">Удалить и в чёрный список</button>' : ''}</div>`);
  onK(m, {
    open: () => profile(x.user_id),
    role: () => cAct('set_role', {c: id, who: x.user_id, r: x.role === 'admin' ? 'member' : 'admin'}, back),
    del: () => cAct('remove_member', {c: id, who: x.user_id}, back),
    ban: () => cAct('ban_member', {c: id, who: x.user_id, ban: true}, back)
  });
}
async function peopleWindow(id, adminsOnly) {
  const c = gById(id), data = await membersOf(id); if (!data) return;
  const group = c.kind === 'group', rows = data.filter(x => !adminsOnly || x.role !== 'member');
  const el = page(adminsOnly ? 'Администраторы' : group ? 'Участники' : 'Подписчики', `${!adminsOnly && (gBoss(id) || c.can_add) ? `<div class="ucardx">${uRow('add', 'plus', group ? 'Добавить участников' : 'Добавить подписчиков')}${gBoss(id) ? uRow('link', 'clip', 'Пригласить по ссылке') : ''}</div>` : ''}<div class="ucardx">${rows.map(x => memberRow(x, id)).join('')}</div>${adminsOnly && G.roles[id] === 'owner' ? '<p class="hint">Чтобы назначить администратора, нажмите на участника в списке участников.</p>' : ''}`);
  onK(el, {add: () => addWindow(id, data.map(x => x.user_id)), link: () => linkWindow(id)});
  el.querySelectorAll('[data-u]').forEach(b => b.onclick = () => memberMenu(id, data.find(x => x.user_id === b.dataset.u), () => peopleWindow(id, adminsOnly)));
}
async function inviteUrl(id, renew) {
  const {data, error} = await db.rpc('invite_code', {c: id, renew});
  if (error) { toast(cErr(error)); return null; }
  return location.origin + location.pathname + '?join=' + data;
}
const copyText = t => navigator.clipboard?.writeText(t).then(() => toast('Скопировано')).catch(() => toast(t));
const shareText = t => navigator.share ? navigator.share({url: t}).catch(() => {}) : copyText(t);
async function qrLink(url) {
  if (!window.qrcode) await new Promise(done => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'; s.onload = s.onerror = done; document.head.append(s); });
  if (!window.qrcode) return toast('Нет связи, попробуйте позже');
  const q = qrcode(0, 'M'); q.addData(url); q.make();
  sheet('QR-код', `<div class="qr">${q.createSvgTag({cellSize: 6, margin: 12, scalable: true})}</div>`);
}
const shortLink = u => 'Приглашение · ' + (new URL(u).searchParams.get('join') || '').slice(0, 8);
const linkCard = url => `<div class="cap">Ссылка-приглашение</div><div class="ucardx pad2"><div class="linkbox"><span class="grow cut">${esc(shortLink(url))}</span><button type="button" class="ib" data-k="more" aria-label="Ещё">${vi(V.dots)}</button></div><div class="row"><button type="button" class="btn grow" data-k="copy">Скопировать</button><button type="button" class="btn grow" data-k="share">Поделиться</button></div></div>`;
const linkActions = (id, url, redraw) => ({
  copy: () => copyText(url), share: () => shareText(url),
  more: () => { const m = sheet('Ссылка', `<div class="group"><button class="set" data-k="qr">Получить QR-код</button><button class="set red" data-k="reset">Сбросить ссылку</button></div>`); onK(m, {qr: () => qrLink(url), reset: async () => { if (await inviteUrl(id, true)) redraw(); }}); }
});
async function linkWindow(id) {
  const url = await inviteUrl(id, false); if (!url) return;
  const el = page('Пригласительные ссылки', linkCard(url) + '<p class="hint">По этой ссылке можно вступить. Вы можете сбросить её в любой момент.</p>');
  onK(el, linkActions(id, url, () => linkWindow(id)));
}
async function bansWindow(id) {
  const {data, error} = await db.from('chat_bans').select('*').eq('chat_id', id);
  if (error) return toast(cErr(error));
  await people(data.map(x => x.user_id));
  const el = page('Чёрный список', `<div class="ucardx">${data.map(x => `<button type="button" class="item" data-u="${esc(x.user_id)}">${avatar(S.people[x.user_id])}<span class="grow cut"><b>${esc(S.people[x.user_id]?.name || '')}</b></span><span class="val">Разблокировать</span></button>`).join('') || '<p class="mut center-text">Список пуст</p>'}</div>`);
  el.querySelectorAll('[data-u]').forEach(b => b.onclick = () => cAct('ban_member', {c: id, who: b.dataset.u, ban: false}, () => bansWindow(id)));
}
async function statsWindow(id) {
  const {data, error} = await db.rpc('chat_stats', {c: id});
  if (error) return toast(cErr(error));
  page('Статистика', `<div class="ucardx">${[['members', 'Участников'], ['posts', 'Сообщений'], ['week', 'Сообщений за 7 дней'], ['reactions', 'Реакций'], ['comments', 'Комментариев']].map(([k, n]) => `<div class="urow"><span class="grow">${n}</span><span class="val">${Number(data[k]) || 0}</span></div>`).join('')}</div>`);
}

/* ---------- профиль группы / канала ---------- */
groupInfo = async id => {
  const c = gById(id); if (!c) return;
  const data = await membersOf(id); if (!data) return;
  const group = c.kind === 'group', boss = gBoss(id), owner = G.roles[id] === 'owner', canAdd = boss || (group && c.can_add);
  const pub = c.username ? location.origin + location.pathname + '?chat=' + c.username : '';
  const url = !group && boss && !pub ? await inviteUrl(id, false) : '';
  const tile = (k, icon, name) => `<button type="button" data-k="${k}">${vi(V[icon])}<span>${name}</span></button>`;
  const el = page('', `<div class="uhead">${gAv(c, true)}<h2>${esc(c.title)}</h2><div class="mut">${!group && c.username ? 'публичный канал' : count(data.length, group)}</div></div>
    <div class="utiles">${tile('chat', 'talk', 'Чат')}${pub || url ? tile('share', 'forward', 'Поделиться') : ''}${tile('leave', 'out', 'Покинуть')}</div>
    ${c.about || c.username || url ? `<div class="ucardx">${c.about ? `<div class="uinfo2">${esc(c.about)}<small>Описание</small></div>` : ''}${c.username || url ? `<div class="uinfo2 row"><span class="grow cut">${esc(c.username ? '@' + c.username : shortLink(url))}<small>${c.username ? 'Публичный адрес' : 'Ссылка-приглашение'}</small></span><button type="button" class="ib" data-k="qr" aria-label="QR-код">${vi(V.qr)}</button></div>` : ''}</div>` : ''}
    ${group ? `<div class="ucardx">${canAdd ? uRow('add', 'plus', 'Добавить участников') : ''}${data.map(x => memberRow(x, id)).join('')}</div>`
      : boss ? `<div class="ucardx">${uRow('mem', 'contacts', 'Подписчики', data.length)}${uRow('adm', 'star', 'Администраторы', data.filter(x => x.role !== 'member').length)}${uRow('edit', 'gear', 'Настройки канала')}</div>` : ''}`);
  const bar = document.querySelector('#modal .bar');
  bar.insertAdjacentHTML('beforeend', `<span class="grow"></span>${boss ? `<button type="button" class="ib" data-k="edit" aria-label="Изменить">${vi(V.edit)}</button>` : ''}<button type="button" class="ib" data-k="menu" aria-label="Меню">${vi(V.dots)}</button>`);
  const map = {
    chat: () => { closeModal(); openGroup(id); }, share: () => shareText(pub || url), qr: () => qrLink(pub || url), leave: () => leaveChat(id),
    add: () => addWindow(id, data.map(x => x.user_id)), mem: () => peopleWindow(id), adm: () => peopleWindow(id, true), edit: () => editChat(id, data),
    menu: () => {
      const m = sheet(c.title, `<div class="group">${boss ? '<button class="set" data-k="stats">Статистика</button>' : ''}${pub ? '<button class="set" data-k="share">Поделиться</button>' : ''}<button class="set" data-k="leave">${group ? 'Покинуть группу' : 'Покинуть канал'}</button></div>`);
      onK(m, {stats: () => statsWindow(id), share: () => { closeModal(); shareText(pub); }, leave: () => leaveChat(id)});
    }
  };
  onK(el, map); onK(bar, map);
  el.querySelectorAll('[data-u]').forEach(b => b.onclick = () => memberMenu(id, data.find(x => x.user_id === b.dataset.u), () => groupInfo(id)));
  const box = tabsBox();
  if (box) { const r = await db.from('posts').select('*').eq('chat_id', id).order('id', {ascending: false}).limit(500); mediaTabs(box, r.data || []); }
};

/* ---------- «Изменить» ---------- */
editChat = (id, members) => {
  const c = gById(id), group = c.kind === 'group', boss = gBoss(id);
  if (!boss) return;
  const d = {name: c.title, about: c.about || '', pic: c.avatar || null, uname: c.username || '', send: c.can_send !== false, media: c.can_media !== false, add: !!c.can_add, slow: c.slow || 0,
    react: c.reactions !== false, nocopy: !!c.no_copy, pin: !!c.can_pin, deny: [...(c.denied || [])]};
  const permCount = () => `${[d.send, d.media, d.add, d.pin, d.react].filter(Boolean).length}/5`;
  const save = async () => {
    let r = await db.rpc('update_chat', {c: id, name: d.name.trim() || c.title, descr: d.about, pic: d.pic, uname: d.uname.trim(), send: d.send, media_on: d.media, add_on: d.add, slow_s: d.slow});
    if (!r.error) r = await db.rpc('set_chat_opts', {c: id, react: d.react, nocopy: d.nocopy, pin: d.pin, deny: d.deny});
    if (r.error) return toast(cErr(r.error));
    await groupsLoad(); chat(); toast('Сохранено'); groupInfo(id);
  };
  const main = () => {
    const el = page('Изменить', `<div class="ucardx pad2"><div class="row">${gAv({...c, avatar: d.pic}, true)}<input id="et" class="line-in grow" maxlength="64" value="${esc(d.name)}"></div>
        <label class="urow accent">${vi(V.camera)}<span class="grow">Выбрать фотографию</span><input type="file" accept="image/*" hidden></label><input id="ed" class="line-in" maxlength="255" placeholder="Описание (необязательно)" value="${esc(d.about)}"></div>
      <div class="ucardx">${uRow('type', group ? 'contacts' : 'bell', group ? 'Тип группы' : 'Тип канала', d.uname ? (group ? 'Публичная' : 'Публичный') : (group ? 'Частная' : 'Частный'))}</div>
      <div class="ucardx">${uRow('react', 'smile', 'Реакции', d.react ? 'Все' : 'Выкл.')}${group ? uRow('perm', 'lock', 'Разрешения', permCount()) : ''}${uRow('link', 'clip', 'Пригласительные ссылки', '1')}${uRow('adm', 'star', 'Администраторы', members.filter(x => x.role !== 'member').length)}${uRow('mem', 'contacts', group ? 'Участники' : 'Подписчики', members.length)}${uRow('entry', 'save', 'Приветствие и заявки')}${uRow('reqs', 'user', 'Заявки на вступление')}${uRow('links', 'clock', 'Управление приглашениями')}${uRow('bans', 'report', 'Чёрный список')}${uRow('stats', 'data', 'Статистика')}</div>
      ${G.roles[id] === 'owner' ? `<div class="ucardx">${uRow('del', 'trash', group ? 'Удалить и покинуть группу' : 'Удалить канал', '', true)}</div>` : ''}`, save);
    el.querySelector('#et').oninput = e => d.name = e.target.value;
    el.querySelector('#ed').oninput = e => d.about = e.target.value;
    el.querySelector('input[type=file]').onchange = async e => {
      if (!e.target.files[0]) return;
      try { d.pic = await shrink(e.target.files[0]); main(); } catch (x) { fail(x); }
    };
    onK(el, {
      type, perm, link: up(() => linkWindow(id)), adm: up(() => peopleWindow(id, true)), mem: up(() => peopleWindow(id)), bans: up(() => bansWindow(id)), entry: up(() => entryWindow(id)), reqs: up(() => requestsWindow(id)), links: up(() => linksWindow(id)), stats: up(() => statsWindow(id)), del: () => leaveChat(id),
      react: b => { d.react = !d.react; b.querySelector('.val').textContent = d.react ? 'Все' : 'Выкл.'; }
    });
    /* «назад» из вложенных экранов возвращает сюда */
  };
  const back = () => { const b = document.querySelector('#modal [data-close]'); if (b) { b.removeAttribute('data-close'); b.dataset.up = '1'; b.onclick = main; } };
  const up = fn => async () => { await fn(); back(); };
  const type = async () => {
    const url = await inviteUrl(id, false), w = group ? 'группа' : 'канал';
    const el = page(group ? 'Настройки группы' : 'Настройки канала', `<div class="ucardx">
        <label class="urow"><input type="radio" name="t" value="0" ${d.uname ? '' : 'checked'}><span class="grow">${group ? 'Частная' : 'Частный'} ${w}<small>Вступить можно только по пригласительной ссылке.</small></span></label>
        <label class="urow"><input type="radio" name="t" value="1" ${d.uname ? 'checked' : ''}><span class="grow">${group ? 'Публичная' : 'Публичный'} ${w}<small>Можно найти через поиск и вступить.</small></span></label></div>
      <div id="pub" ${d.uname ? '' : 'hidden'}><div class="cap">Публичный адрес</div><div class="ucardx pad2"><input id="eu" class="line-in" maxlength="32" autocapitalize="off" placeholder="адрес латиницей" value="${esc(d.uname)}"></div><p class="hint">Латиница, цифры и _, от 4 символов.</p></div>
      ${url ? linkCard(url) : ''}<div class="cap">Сохранение контента</div><div class="ucardx">${sw_('nc', 'Запретить копирование', d.nocopy)}</div><p class="hint">Скрывает копирование и пересылку в приложении. От снимка экрана не защищает.</p>`, save);
    el.querySelectorAll('[name=t]').forEach(x => x.onchange = () => { el.querySelector('#pub').hidden = x.value === '0'; if (x.value === '0') d.uname = el.querySelector('#eu').value = ''; });
    el.querySelector('#eu').oninput = e => d.uname = e.target.value;
    el.querySelector('#nc').onchange = e => d.nocopy = e.target.checked;
    if (url) onK(el, linkActions(id, url, type));
    back();
  };
  const perm = (open = false) => {
    const el = page('Разрешения', `<div class="ucardx"><div class="cap">Возможности участников:</div>
        ${sw_('p1', 'Отправка текстовых сообщений', d.send)}${sw_('p2', 'Отправка медиа', d.media, ` <button type="button" class="more" data-more>${DENY.length - d.deny.length}/${DENY.length} ▾</button>`)}
        <div class="subperm" ${open === true ? '' : 'hidden'}>${DENY.map(([k, n]) => `<label class="urow"><input type="checkbox" data-deny="${k}" ${d.deny.includes(k) ? '' : 'checked'}><span class="grow">${n}</span></label>`).join('')}</div>
        ${sw_('p3', 'Добавление участников', d.add)}${sw_('p4', 'Закрепление сообщений', d.pin)}${sw_('p5', 'Реакции', d.react)}</div>
      <div class="ucardx pad2"><div class="cap">Медленный режим</div><div class="slowl">${SLOW.map(([, n]) => `<span>${n}</span>`).join('')}</div><input type="range" id="slow" min="0" max="${SLOW.length - 1}" value="${Math.max(0, SLOW.findIndex(s => s[0] === d.slow))}"></div><p class="hint">Как часто каждый участник может писать в группу.</p>`, save);
    el.querySelector('[data-more]').onclick = e => { e.preventDefault(); const s = el.querySelector('.subperm'); s.hidden = !s.hidden; };
    el.onchange = () => {
      [d.send, d.media, d.add, d.pin, d.react] = ['p1', 'p2', 'p3', 'p4', 'p5'].map(x => el.querySelector('#' + x).checked);
      d.deny = [...el.querySelectorAll('[data-deny]')].filter(x => !x.checked).map(x => x.dataset.deny);
      el.querySelector('[data-more]').textContent = `${DENY.length - d.deny.length}/${DENY.length} ▾`;
    };
    el.querySelector('#slow').oninput = e => d.slow = SLOW[+e.target.value][0];
    back();
  };
  main();
};

/* ---------- запреты в самом чате ---------- */
const cChat = chat;
chat = () => { cChat(); $('.chat').classList.toggle('nocopy', !!(S.group && gById(S.group)?.no_copy && !gBoss(S.group))); };
const cMenu = postMenu;
postMenu = m => {
  if (!m) return;
  cMenu(m);
  const box = document.querySelector('#modal .group'), c = gById(m.chat_id); if (!box || !c) return;
  if (c.reactions === false) box.querySelector('.emojis')?.remove();
  if (c.no_copy && !gBoss(c.id)) [...box.querySelectorAll('button')].forEach(b => { if (b.dataset.x === 'fwd' || b.hasAttribute('data-pick') || /Копировать/.test(b.textContent)) b.remove(); });
  if (c.can_pin && c.kind === 'group' && !gBoss(c.id)) {
    const pinned = c.pinned === m.id;
    box.insertAdjacentHTML('beforeend', `<button class="set" data-cpin>${pinned ? 'Открепить' : 'Закрепить'}</button>`);
    box.querySelector('[data-cpin]').onclick = () => { closeModal(); cAct('pin_post', {c: c.id, p: pinned ? null : m.id}, () => { c.pinned = pinned ? null : m.id; groupFeed(); }); };
  }
};

/* ---------- звёзды выдаёт только владелец ---------- */
const isOwner = () => S.people[me.id]?.staff === 'owner';
function grantWindow(who) {
  const el = sheet('Начислить звёзды: ' + (S.people[who]?.name || ''), '<input id="gs" type="number" inputmode="numeric" placeholder="Сколько (с минусом — списать)"><button type="button" class="btn">Начислить</button>');
  el.querySelector('.btn').onclick = async () => {
    const n = Math.trunc(+el.querySelector('#gs').value);
    if (!n || Math.abs(n) > 100000) return toast('Введите число до 100000');
    cAct('grant_stars', {who, n}, () => { closeModal(); toast('Готово'); });
  };
}
const cProfile = profile;
profile = async id => {
  await cProfile(id);
  const shop_ = document.querySelector('#modal [data-shop]');
  if (id === me.id || !shop_ || !isOwner()) return;
  shop_.insertAdjacentHTML('afterend', '<button type="button" class="btn soft" data-grant>Начислить звёзды</button>');
  document.querySelector('#modal [data-grant]').onclick = () => grantWindow(id);
};
const cStars = starsWindow;
const starsOwner = async () => {
  await cStars();
  const pad = document.querySelector('#modal .pad'); if (!pad || !isOwner()) return;
  pad.insertAdjacentHTML('beforeend', '<button type="button" class="btn soft" data-grant>Начислить себе</button>');
  pad.querySelector('[data-grant]').onclick = () => grantWindow(me.id);
};
starsWindow = Object.assign(starsOwner, {tab: 'all'});

/* ---------- ссылка на публичный чат ?chat=адрес ---------- */
const wantChat = new URLSearchParams(location.search).get('chat');
if (wantChat) sessionStorage.setItem('vigram.chat', wantChat);
const cBoot = setInterval(async () => {
  const u = sessionStorage.getItem('vigram.chat');
  if (!u) return clearInterval(cBoot);
  if (!me || !S.people[me.id] || !G.ready || !document.querySelector('.view')) return;
  clearInterval(cBoot); sessionStorage.removeItem('vigram.chat'); history.replaceState(null, '', location.pathname);
  const {data} = await db.from('chats').select('*').eq('username', u.toLowerCase());
  const c = data?.[0]; if (!c) return toast('Канал не найден');
  if (gById(c.id)) openGroup(c.id); else previewChat(c);
}, 600);
