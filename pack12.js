/* папки, свайп в архив, поиск в чате, выделение сообщений, вкладки медиа, листание фото */
/* ---------- папки ---------- */
const folders = () => { try { return JSON.parse(store(key('folders')) || '[]'); } catch (e) { return []; } };
const saveFolders = f => store(key('folders'), JSON.stringify(f));
let folder = -1;
const chatName = id => String(id).startsWith('g') ? gById(+id.slice(1))?.title : S.people[id] && title(S.people[id]);
function folderWindow(i) {
  const all = folders(), f = all[i] || {name: '', ids: []};
  const ids = [...new Set([...S.msgs.map(peerOf), ...G.chats.map(c => 'g' + c.id)])].filter(chatName);
  const el = modal(all[i] ? 'Папка' : 'Новая папка', `<input maxlength="16" placeholder="Название папки" value="${esc(f.name)}"><div class="group">${ids.map(id => `<label class="set"><span class="grow">${esc(chatName(id))}</span><input type="checkbox" value="${esc(id)}" ${f.ids.includes(id) ? 'checked' : ''}></label>`).join('') || '<p class="mut">Пока нет чатов</p>'}</div><button class="btn">Сохранить</button>${all[i] ? '<button class="link red">Удалить папку</button>' : ''}`);
  el.querySelector('.btn').onclick = () => {
    const name = el.querySelector('input').value.trim();
    if (!name) return toast('Введите название');
    const v = {name, ids: [...el.querySelectorAll(':checked')].map(x => x.value)};
    all[i] ? all[i] = v : all.push(v); saveFolders(all); folder = all[i] ? i : all.length - 1; closeModal(); list();
  };
  const del = el.querySelector('.link'); if (del) del.onclick = () => { all.splice(i, 1); saveFolders(all); folder = -1; closeModal(); list(); };
}
const pList = list;
list = () => {
  pList();
  const chips = $('.view .chips'), el = $('.view .list'); if (!chips || !el || S.tab !== 'chats' || !me) return;
  const all = folders(); if (!all[folder]) folder = -1;
  chips.classList.add('folders');
  chips.innerHTML = [['Все чаты', -1], ...all.map((f, i) => [f.name, i])].map(([n, i]) => `<button type="button" data-f="${i}" class="${folder === i ? 'on' : ''}">${esc(n)}</button>`).join('') + '<button type="button" data-f="new" aria-label="Новая папка">+ Папка</button>';
  chips.querySelectorAll('button').forEach(b => {
    const i = b.dataset.f === 'new' ? all.length : +b.dataset.f;
    b.onclick = () => { if (b.dataset.f === 'new') return folderWindow(i); if (i === folder && i >= 0) return folderWindow(i); folder = i; list(); };
    b.oncontextmenu = e => { e.preventDefault(); if (i >= 0) folderWindow(i); };
  });
  if (folder >= 0 && !S.q) el.querySelectorAll('.item').forEach(b => {
    const id = b.dataset.id || (b.dataset.g && 'g' + b.dataset.g);
    if (!all[folder].ids.includes(id)) b.style.display = 'none';
  });
};

/* ---------- свайп в архив ---------- */
let sw = null;
document.addEventListener('touchstart', e => { const b = e.target.closest?.('.view .list .item[data-id]'); sw = b && {b, x: e.touches[0].clientX, y: e.touches[0].clientY}; }, {passive: true});
document.addEventListener('touchend', e => {
  if (!sw) return;
  const t = e.changedTouches[0], dx = t.clientX - sw.x, dy = Math.abs(t.clientY - sw.y), id = sw.b.dataset.id; sw = null;
  if (dx > -90 || dy > 40 || S.tab !== 'chats' || S.q) return;
  e.preventDefault(); toggleSet('arch', id); toast(chatSet('arch').has(id) ? 'Чат в архиве' : 'Чат возвращён'); list();
}, {passive: false});

/* ---------- поиск по чату ---------- */
function searchChat() {
  const rows = S.group ? G.posts : S.msgs.filter(m => peerOf(m) === S.peer);
  const el = modal('Поиск в чате', '<input placeholder="Что ищем?" autocapitalize="off"><div class="group found"></div>');
  const box = el.querySelector('.found'), input = el.querySelector('input');
  input.oninput = () => {
    const q = input.value.trim().toLowerCase();
    const hit = q ? rows.filter(m => m.body.toLowerCase().includes(q)).slice(-50).reverse() : [];
    box.innerHTML = hit.map(m => `<button type="button" class="set" data-id="${m.id}"><span class="grow cut">${esc(m.body)}</span><span class="mut">${day(m.created_at)}</span></button>`).join('') || (q ? '<p class="mut">Ничего не найдено</p>' : '');
    box.querySelectorAll('[data-id]').forEach(b => b.onclick = () => {
      closeModal();
      const t = document.querySelector(`.feed [data-id="${b.dataset.id}"]`); if (!t) return;
      t.scrollIntoView({block: 'center'}); t.classList.add('flash'); setTimeout(() => t.classList.remove('flash'), 1600);
    });
  };
  input.focus();
}
const pDots = dotsMenu;
dotsMenu = () => {
  pDots();
  const g = document.querySelector('#modal .group'); if (!g) return;
  g.insertAdjacentHTML('afterbegin', '<button class="set" data-find>Поиск в чате</button>');
  g.querySelector('[data-find]').onclick = searchChat;
};
const pChat = chat;
chat = () => { picked.clear(); pChat(); const g = $('.chat .gift-btn'); if (g && S.peer && !S.group && !S.bot) g.onclick = dotsMenu; };
const pGroupChat = groupChat;
groupChat = () => {
  pGroupChat();
  const bar = $('.chat .bar'); if (!bar || bar.querySelector('[data-find]')) return;
  bar.insertAdjacentHTML('beforeend', `<button type="button" class="ib" data-find aria-label="Поиск">${vi(V.search)}</button>`);
  bar.querySelector('[data-find]').onclick = searchChat;
};

/* ---------- выделение нескольких сообщений ---------- */
const picked = new Set();
const pickedRows = () => (S.group ? G.posts : S.msgs).filter(m => picked.has(m.id));
function paintPicked() {
  document.querySelectorAll('.feed .msg').forEach(m => m.classList.toggle('picked', picked.has(+m.dataset.id)));
  $('.selbar')?.remove();
  if (!picked.size) return;
  const rows = pickedRows(), canDel = !S.group || rows.every(m => m.sender === me.id) || gBoss(S.group);
  $('.chat').insertAdjacentHTML('afterbegin', `<div class="selbar"><button type="button" class="ib" data-s="x" aria-label="Отмена">${vi(V.x)}</button><b class="grow">${picked.size}</b><button type="button" class="ib" data-s="copy" aria-label="Копировать">${vi(V.copy)}</button><button type="button" class="ib" data-s="fwd" aria-label="Переслать">${vi(V.forward)}</button>${canDel ? `<button type="button" class="ib" data-s="del" aria-label="Удалить">${vi(V.trash)}</button>` : ''}</div>`);
  document.querySelectorAll('.selbar [data-s]').forEach(b => b.onclick = () => {
    const a = b.dataset.s, list_ = pickedRows().sort((x, y) => x.id - y.id);
    if (a === 'x') return unpick();
    if (a === 'copy') { navigator.clipboard?.writeText(list_.map(m => m.body).join('\n')).then(() => toast('Скопировано')).catch(() => {}); unpick(); }
    if (a === 'fwd') forwardMany(list_);
    if (a === 'del') deleteMany(list_);
  });
}
const unpick = () => { picked.clear(); paintPicked(); };
document.addEventListener('click', e => {
  if (!picked.size) return;
  const m = e.target.closest?.('.feed .msg'); if (!m) return;
  e.stopPropagation(); e.preventDefault();
  const id = +m.dataset.id; picked.delete(id) || picked.add(id); paintPicked();
}, true);
function forwardMany(rows) {
  const ids = [me.id, ...contactIds()], chats = G.chats.filter(c => c.kind === 'group' || gBoss(c.id)), fromGroup = !!S.group;
  const el = modal('Переслать', `<div class="group">${ids.map(i => person(i, i === me.id ? 'Избранное' : '@' + S.people[i].username)).join('')}${chats.map(c => `<button class="item" data-id="g${c.id}">${gAv(c)}<span class="grow"><b>${esc(c.title)}</b></span></button>`).join('')}</div>`);
  el.querySelectorAll('[data-id]').forEach(b => b.onclick = async () => {
    const to = b.dataset.id, group = to.startsWith('g'); closeModal(); unpick(); toast('Пересылаем…');
    let failed = 0;
    for (const m of rows) {
      let r = {};
      if (!fromGroup && !group) {
        let path = null;
        if (m.media) { path = `${me.id}/${to}/${Date.now()}.${m.media.split('.').pop()}`; r = await db.storage.from('media').copy(m.media, path); }
        if (!r.error) r = await db.rpc('forward_message', {mid: m.id, peer: to, path});
      } else if (m.media) {
        await loadMedia([m]);
        await sendMedia(to, await (await fetch(links[m.media].url)).blob(), m.media_type, m.media.split('.').pop(), m.duration, m.body);
      } else r = group ? await db.from('posts').insert({chat_id: +to.slice(1), body: m.body}) : await db.from('messages').insert({recipient: to, body: m.body});
      if (r.error) failed++;
    }
    await load(); toast(failed ? 'Не переслано: ' + failed : 'Переслано');
  });
}
function deleteMany(rows) {
  const group = S.group, mine = rows.every(m => m.sender === me.id);
  const el = sheet(`Удалить (${rows.length})`, group ? '<button class="btn" data-d="all">Удалить у всех</button>' : `${mine ? '<button class="btn" data-d="all">Удалить у всех</button>' : ''}<button class="btn soft" data-d="me">Удалить только у меня</button>`);
  el.querySelectorAll('[data-d]').forEach(b => b.onclick = async () => {
    const all = b.dataset.d === 'all'; closeModal(); unpick();
    for (const m of rows) {
      const r = all ? await db.from(group ? 'posts' : 'messages').delete().eq('id', m.id) : await db.from('hidden').insert({message_id: m.id});
      if (r.error) return toast(r.error.message);
      if (all && m.media && m.sender === me.id) db.storage.from('media').remove([m.media]);
      if (!group) { if (!all) hidden.add(m.id); S.msgs = S.msgs.filter(x => x.id !== m.id); }
    }
    group ? postsLoad() : (feed(), list());
  });
}
const addPick = (box, id) => {
  box.insertAdjacentHTML('beforeend', '<button type="button" class="set" data-pick>Выбрать</button>');
  box.querySelector('[data-pick]').onclick = e => { e.stopPropagation(); S.sel = null; closeModal(); const p = $('#extra'); if (p) p.innerHTML = ''; picked.add(id); paintPicked(); };
};
const pExtra = extra;
extra = () => { pExtra(); const box = S.sel && document.querySelector('#extra .plist'); if (box) addPick(box, S.sel); };
const pPostMenu = postMenu;
postMenu = m => { if (!m) return; pPostMenu(m); const box = document.querySelector('#modal .group'); if (box) addPick(box, m.id); };
const pFeed = feed;
feed = down => { pFeed(down); if (picked.size) paintPicked(); };
const pGroupFeed = groupFeed;
groupFeed = down => { pGroupFeed(down); if (picked.size) paintPicked(); };

/* ---------- медиа, файлы, ссылки, голосовые ---------- */
const LINK = /https?:\/\/[^\s<>"']+/g;
async function mediaTabs(box, rows) {
  await loadMedia(rows);
  if (!box.isConnected) return;
  rows = [...rows].sort((a, b) => b.id - a.id);
  const url = m => esc(links[m.media]?.url || '');
  const tabs = {
    'Медиа': () => { const x = rows.filter(m => ['image', 'video', 'circle'].includes(m.media_type)); return x.length && `<div class="mgrid">${x.map(m => m.media_type === 'image' ? `<img class="photo" src="${url(m)}" alt="Фото">` : `<video src="${url(m)}" controls playsinline preload="metadata"></video>`).join('')}</div>`; },
    'Файлы': () => rows.filter(m => m.media_type === 'file').map(m => `<a class="set" target="_blank" rel="noopener" href="${url(m)}"><span class="grow cut">${esc(m.body)}</span><span class="mut">${day(m.created_at)}</span></a>`).join(''),
    'Ссылки': () => rows.flatMap(m => (m.media ? [] : m.body.match(LINK) || []).map(l => `<a class="set" target="_blank" rel="noopener noreferrer" href="${esc(l)}"><span class="grow cut">${esc(l)}</span></a>`)).join(''),
    'Голосовые': () => rows.filter(m => m.media_type === 'voice').map(m => `<div class="vrow"><span class="mut">${day(m.created_at)}, ${hm(m.created_at)}</span><audio controls preload="none" src="${url(m)}"></audio></div>`).join('')
  };
  box.innerHTML = `<div class="chips tabs">${Object.keys(tabs).map(t => `<button type="button">${t}</button>`).join('')}</div><div class="tabbody"></div>`;
  const body = box.querySelector('.tabbody'), btns = [...box.querySelectorAll('.tabs button')];
  const show = b => {
    btns.forEach(x => x.classList.toggle('on', x === b));
    body.innerHTML = tabs[b.textContent]() || '<p class="mut center-text">Пока пусто</p>';
    body.querySelectorAll('img.photo').forEach(i => i.onclick = () => viewPhoto(i.src));
  };
  btns.forEach(b => b.onclick = () => show(b));
  show(btns[0]);
}
const tabsBox = () => { const pad = document.querySelector('#modal .pad'); if (!pad) return; const box = document.createElement('div'); box.className = 'media-tabs'; pad.append(box); return box; };
const pProfile = profile;
profile = async id => {
  await pProfile(id);
  if (id === me.id) return;
  const box = tabsBox(); if (box) mediaTabs(box, S.msgs.filter(m => peerOf(m) === id));
};
const pInfo = groupInfo;
groupInfo = async id => {
  await pInfo(id);
  const box = tabsBox(); if (!box) return;
  const {data} = await db.from('posts').select('*').eq('chat_id', id).order('id', {ascending: false}).limit(500);
  mediaTabs(box, data || []);
};

/* ---------- листание фото ---------- */
const pView = viewPhoto;
viewPhoto = url => {
  const all = [...new Set([...document.querySelectorAll('.feed img.photo, .mgrid img')].map(i => i.src))];
  let i = all.findIndex(u => u === new URL(url, location.href).href);
  pView(url);
  const img = document.querySelector('#modal img.full'); if (!img || i < 0 || all.length < 2) return;
  const head = document.querySelector('#modal .bar b');
  const go = d => { i = Math.min(all.length - 1, Math.max(0, i + d)); img.src = all[i]; head.textContent = `${i + 1} из ${all.length}`; };
  go(0);
  let x = 0;
  img.ontouchstart = e => { x = e.touches[0].clientX; };
  img.ontouchend = e => { const d = e.changedTouches[0].clientX - x; if (Math.abs(d) > 50) go(d < 0 ? 1 : -1); };
  img.onclick = e => go(e.clientX < innerWidth / 3 ? -1 : 1);
};
