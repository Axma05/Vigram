/* комментарии и теги, меню скрепки и «три точки», черновики, отложенные и исчезающие, альбомы, истории, QR, аккаунты */
const nErr = e => /schema cache|does not exist|scheduled|stor|ttl|tick/.test(e.message) ? 'Сначала выполните stage18.sql в Supabase' : e.message;
const lineIco = d => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const NI = {
  phone: lineIco('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'),
  video: lineIco('<rect x="3" y="6" width="12" height="12" rx="3"/><path d="M15 10.5l6-3.5v10l-6-3.5"/>'),
  dots: lineIco('<path d="M12 5h.01M12 12h.01M12 19h.01" stroke-width="3.2"/>'),
  gallery: lineIco('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="9.5" r="1.5"/><path d="M21 16l-5-5-9 9"/>'),
  file: lineIco('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5"/>'),
  circle: lineIco('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/>'),
  poll: lineIco('<path d="M6 20v-7M12 20V5M18 20v-10" stroke-width="3"/>'),
  clock: lineIco('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  talk: lineIco('<path d="M12 4c-5 0-9 3.3-9 7.5 0 2.2 1.1 4.1 2.9 5.5L5 21l4.5-2.3c.8.2 1.6.3 2.500.3 5 0 9-3.3 9-7.5S17 4 12 4z"/>'),
  share: lineIco('<path d="M13 5l8 7-8 7v-4C8 15 5 16.5 3 19c.5-6 4-9.5 10-10z" fill="currentColor"/>')
};
const key = k => `vigram.${k}.${me.id}`;
const sheet = (head, html) => { const el = modal(head, html, false); el.classList.add('sheet'); return el; };
const plural = n => n % 10 === 1 && n % 100 !== 11 ? 'комментарий' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'комментария' : 'комментариев';
const pickFiles = (accept, many, done) => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = many; i.onchange = () => done([...i.files]); i.click(); };

/* ---------- звонки и три точки ---------- */
const nCalls = callButtons;
callButtons = () => {
  nCalls();
  const b = document.querySelectorAll('.chat .bar .callbtn');
  if (b.length === 2) { b[0].innerHTML = NI.phone; b[1].innerHTML = NI.video; }
};
const TTL = [[0, 'Выкл'], [60, '1 минута'], [86400, '1 день'], [604800, '1 неделя']];
function dotsMenu() {
  const id = S.peer, el = sheet(title(S.people[id]), `<div class="group"><button class="set" data-k="gift">Отправить подарок</button><button class="set" data-k="mute">${chatSet('mute').has(id) ? 'Включить звук' : 'Выключить звук'}</button><button class="set" data-k="ttl">Исчезающие сообщения</button><button class="set" data-k="later">Отложенные сообщения</button><button class="set" data-k="unread">Пометить непрочитанным</button><button class="set" data-k="profile">Профиль</button></div>`);
  el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
    const k = b.dataset.k; closeModal();
    if (k === 'gift') shop(id);
    if (k === 'mute') toggleSet('mute', id);
    if (k === 'ttl') ttlWindow(id);
    if (k === 'later') laterWindow();
    if (k === 'profile') profile(id);
    if (k === 'unread') { if (!chatSet('unread').has(id)) toggleSet('unread', id); S.peer = null; chat(); list(); }
  });
}
async function ttlWindow(peer) {
  const {data, error} = await db.from('chat_ttl').select('*').in('a', [me.id, peer]).in('b', [me.id, peer]);
  if (error) return toast(nErr(error));
  const cur = data.find(r => peer === me.id ? r.a === r.b : r.a !== r.b)?.seconds || 0;
  const el = sheet('Исчезающие сообщения', `<div class="group">${TTL.map(([s, t]) => `<button class="set" data-s="${s}">${t}${s === cur ? ' ✓' : ''}</button>`).join('')}</div><p class="mut">Новые сообщения в этом чате будут удаляться у обоих через выбранное время.</p>`);
  el.querySelectorAll('[data-s]').forEach(b => b.onclick = async () => {
    const r = await db.rpc('set_ttl', {peer, secs: +b.dataset.s});
    if (r.error) return toast(nErr(r.error));
    closeModal(); toast(+b.dataset.s ? 'Таймер включён' : 'Таймер выключен');
  });
}
async function laterWindow() {
  const peer = S.peer, group = S.group, col = peer ? 'recipient' : 'chat_id';
  const {data, error} = await db.from('scheduled').select('*').eq(col, peer || group);
  if (error) return toast(nErr(error));
  const local = new Date(Date.now() + 3600000 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const el = modal('Отложенные', `<textarea id="lt" rows="3" maxlength="4000" placeholder="Сообщение">${esc($('.compose textarea')?.value || '')}</textarea><input id="ld" type="datetime-local" value="${local}"><button class="btn">Запланировать</button>
    ${data.map(x => `<div class="group pad"><div class="row"><span class="mut grow">${day(x.send_at)}, ${hm(x.send_at)}</span><button class="ib" data-d="${x.id}" aria-label="Удалить">✕</button></div><div>${esc(x.body)}</div></div>`).join('')}`);
  el.querySelector('.btn').onclick = async () => {
    const body = el.querySelector('#lt').value.trim(), at = new Date(el.querySelector('#ld').value);
    if (!body || !(at > Date.now())) return toast('Нужен текст и время в будущем');
    const r = await db.from('scheduled').insert({[col]: peer || group, body, send_at: at.toISOString()});
    if (r.error) return toast(nErr(r.error));
    const box = $('.compose textarea'); if (box) { box.value = ''; draftSave(box); }
    closeModal(); toast('Запланировано');
  };
  el.querySelectorAll('[data-d]').forEach(b => b.onclick = async () => { await db.from('scheduled').delete().eq('id', +b.dataset.d); laterWindow(); });
}

/* ---------- меню скрепки и альбомы ---------- */
const shrinkImg = file => new Promise((ok, no) => {
  const img = new Image();
  img.onload = () => {
    const k = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(img.src); c.toBlob(ok, 'image/jpeg', .8);
  };
  img.onerror = no; img.src = URL.createObjectURL(file);
});
async function sendAlbum(files) {
  const to = target();
  for (const f of files.slice(0, 10)) {
    if (f.type.startsWith('image/') && f.type !== 'image/gif') await sendMedia(to, await shrinkImg(f), 'image', 'jpg');
    else if (f.size > 20 * 1024 * 1024) toast('Файл больше 20 МБ');
    else await sendMedia(to, f, f.type.startsWith('video/') ? 'video' : 'file', (f.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || 'bin', null, f.name);
  }
}
function attachMenu() {
  const items = [['gallery', 'Галерея', '#8b5cf6'], ['file', 'Файл', '#2f8fe0'], ['circle', 'Кружок', '#e5484d'], ...(S.group ? [['poll', 'Опрос', '#f0a020']] : []), ['clock', 'Отложить', '#3fb950']];
  const el = sheet('Прикрепить', `<div class="attach">${items.map(([k, t, c]) => `<button type="button" data-k="${k}"><i style="background:${c}">${NI[k]}</i>${t}</button>`).join('')}</div>`);
  el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
    const k = b.dataset.k; closeModal();
    if (k === 'gallery') pickFiles('image/*,video/*', true, sendAlbum);
    if (k === 'file') pickFiles('', false, f => f[0] && pickFile(f[0]));
    if (k === 'circle') recordCircle();
    if (k === 'poll') pollWindow();
    if (k === 'clock') laterWindow();
  });
}
composeButtons = () => {
  const clip = $('.compose .clip'); if (clip) clip.onclick = e => { e.preventDefault(); attachMenu(); };
};
function albums() {
  const feedEl = $('.feed'); if (!feedEl || feedEl.querySelector('.album')) return;
  const rows = S.group ? G.posts : S.msgs;
  let run = [];
  const flush = () => {
    if (run.length > 1) { const box = document.createElement('div'); box.className = 'album' + (run[0][0].classList.contains('out') ? ' out' : ''); run[0][0].before(box); run.forEach(x => box.append(x[0])); }
    run = [];
  };
  [...feedEl.children].forEach(el => {
    const m = el.classList.contains('msg') && el.querySelector('img.photo') && rows.find(x => x.id === +el.dataset.id);
    if (!m) return flush();
    const p = run[run.length - 1]?.[1];
    if (p && (p.sender !== m.sender || new Date(m.created_at) - new Date(p.created_at) > 60000)) flush();
    run.push([el, m]);
  });
  flush();
}

/* ---------- черновики ---------- */
const drafts = () => { try { return JSON.parse(store(key('draft')) || '{}'); } catch (e) { return {}; } };
function draftSave(box) {
  if (S.edit || G.edit || S.bot) return;
  const d = drafts(), k = target(); box.value.trim() ? d[k] = box.value : delete d[k]; store(key('draft'), JSON.stringify(d));
}
function draftLoad() {
  const box = $('.compose textarea'), v = box && !S.bot && drafts()[target()];
  if (v) { box.value = v; box.dispatchEvent(new Event('input', {bubbles: true})); }
}
document.addEventListener('input', e => { if (me && e.target.matches?.('.compose textarea')) draftSave(e.target); });
const nSend = send, nGroupSend = groupSend;
send = async e => { await nSend(e); const b = $('.compose textarea'); if (b) draftSave(b); list(); };
groupSend = async () => { await nGroupSend(); const b = $('.compose textarea'); if (b) draftSave(b); list(); };

const nChat = chat;
chat = () => {
  if (S.peer && chatSet('unread').has(S.peer)) toggleSet('unread', S.peer);
  nChat();
  const g = $('.chat .gift-btn');
  if (g && S.peer && !S.group && !S.bot) { g.innerHTML = NI.dots; g.setAttribute('aria-label', 'Меню'); g.onclick = dotsMenu; }
  if (S.peer || S.group) { draftLoad(); albums(); }
};
const nGroupChat = groupChat;
groupChat = () => { nGroupChat(); draftLoad(); };
const nFeed = feed;
feed = down => { nFeed(down); if (!S.group) albums(); };
const nMenu = chatMenu;
chatMenu = id => {
  nMenu(id);
  document.querySelector('#modal .group')?.insertAdjacentHTML('beforeend', `<button class="set" data-unread>${chatSet('unread').has(id) ? 'Пометить прочитанным' : 'Пометить непрочитанным'}</button>`);
  const b = document.querySelector('#modal [data-unread]'); if (b) b.onclick = () => { toggleSet('unread', id); closeModal(); list(); };
};
const nList = list;
list = () => {
  nList();
  const el = $('.list'); if (!el || !me) return;
  const d = drafts(), un = chatSet('unread');
  el.querySelectorAll('.item[data-id], .item[data-g]').forEach(b => {
    const id = b.dataset.id || 'g' + b.dataset.g, sub = b.querySelector('.cut.mut');
    if (d[id] && sub && id !== String(target()) && S.tab === 'chats' && !S.q) sub.innerHTML = `<span class="draft">Черновик:</span> ${esc(d[id])}`;
    if (un.has(id) && !b.querySelector('.badge')) b.insertAdjacentHTML('beforeend', '<span class="unread">&nbsp;</span>');
  });
  storyBar();
};

/* ---------- комментарии, аватарки и теги ---------- */
const ROLES = {};
const roleTag = r => r === 'owner' ? '<em class="role own">Владелец</em>' : r === 'admin' ? '<em class="role adm">Админ</em>' : '';
async function rolesLoad(id) {
  const {data} = await db.from('members').select('*').eq('chat_id', id);
  ROLES[id] = Object.fromEntries((data || []).map(x => [x.user_id, x.role]));
  await people((data || []).map(x => x.user_id));
}
const nOpen = openGroup;
openGroup = id => { nOpen(id); rolesLoad(id).then(() => { if (S.group === id) groupFeed(); }); };
const nExtra = extraLoad;
extraLoad = async () => { await nExtra(); await people([...new Set(X.c.map(x => x.sender))]); if (S.group) groupFeed(); };
const nGroupFeed = groupFeed;
groupFeed = down => {
  nGroupFeed(down);
  const feedEl = $('.feed'), c = gById(S.group); if (!feedEl || !c) return;
  feedEl.querySelectorAll('.msg').forEach(el => {
    const m = G.posts.find(x => x.id === +el.dataset.id); if (!m) return;
    if (c.kind === 'channel') {
      const bar = el.querySelector('.comments'); if (!bar) return;
      const cm = X.c.filter(x => x.post_id === m.id).sort((a, b) => b.id - a.id);
      const who = [...new Set(cm.map(x => x.sender))].slice(0, 3).map(i => S.people[i]).filter(Boolean);
      bar.innerHTML = `${cm.length ? `<span class="stack">${who.map(p => avatar(p, true)).join('')}</span><span class="grow">${cm.length} ${plural(cm.length)}</span>` : `${NI.talk}<span class="grow">Прокомментировать</span>`}<span>›</span>`;
      el.append(bar);
      const f = document.createElement('span'); f.className = 'share'; f.setAttribute('role', 'button'); f.setAttribute('aria-label', 'Переслать'); f.innerHTML = NI.share;
      tap(f, () => postForward(m)); el.append(f);
    } else {
      const author = el.querySelector('.author'); if (!author) return;
      author.insertAdjacentHTML('beforeend', roleTag(ROLES[c.id]?.[m.sender]));
      el.classList.add('gav');
      const p = S.people[m.sender];
      if (el.classList.contains('end') && p) {
        el.insertAdjacentHTML('beforeend', `<span class="mav" role="button">${avatar(p, true)}</span>`);
        tap(el.querySelector('.mav'), () => profile(p.id));
      }
    }
  });
  albums();
};
const nInfo = groupInfo;
groupInfo = async id => {
  await nInfo(id); await rolesLoad(id);
  document.querySelectorAll('#modal [data-u]').forEach(b => {
    const t = roleTag(ROLES[id]?.[b.dataset.u]); if (!t) return;
    b.lastElementChild.innerHTML = t;
  });
};
commentsWindow = async post => {
  const rows = X.c.filter(x => x.post_id === post.id).sort((a, b) => a.id - b.id);
  await people([...new Set(rows.map(x => x.sender))]);
  await rolesLoad(post.chat_id);
  const el = modal(rows.length ? `${rows.length} ${plural(rows.length)}` : 'Комментарии', `<div class="cfeed"><div class="msg end"><b class="author">${esc(gById(post.chat_id)?.title || '')}</b>${content(post)}<span class="meta">${hm(post.created_at)}</span></div><div class="day">Начало обсуждения</div>
    ${rows.map(x => { const p = S.people[x.sender], out = x.sender === me.id; return `<div class="crow ${out ? 'out' : ''}">${out || !p ? '' : avatar(p, true)}<div class="msg end ${out ? 'out' : ''}" data-c="${x.id}">${out ? '' : `<b class="author">${esc(p?.name || 'Участник')}${roleTag(ROLES[post.chat_id]?.[x.sender])}</b>`}<span>${esc(x.body)}</span><span class="meta">${hm(x.created_at)}</span></div></div>`; }).join('')}</div>
    <form class="cform"><input maxlength="1000" placeholder="Комментарий"><button class="btn" aria-label="Отправить">${IC.plane}</button></form>`);
  el.classList.add('cpage');
  el.querySelector('.cfeed').scrollTop = 1e6;
  const redo = async () => { await extraLoad(); commentsWindow(post); };
  el.querySelector('form').onsubmit = async e => {
    e.preventDefault(); const body = el.querySelector('input').value.trim(); if (!body) return;
    const r = await db.from('comments').insert({post_id: post.id, body}); r.error ? toast(xErr(r.error)) : redo();
  };
  el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
    const x = rows.find(r => r.id === +b.dataset.c);
    if (x.sender !== me.id && !gBoss(post.chat_id)) return;
    const m = sheet('Комментарий', '<button class="btn">Удалить</button>');
    m.querySelector('.btn').onclick = async () => { await db.from('comments').delete().eq('id', x.id); redo(); };
  });
};

/* ---------- истории ---------- */
let STORIES = [], SEEN = [];
async function storiesLoad() {
  const r = await db.from('stories').select('*').order('id');
  if (r.error) return;
  STORIES = r.data;
  SEEN = (await db.from('story_views').select('*')).data || [];
  await people([...new Set(STORIES.map(s => s.owner))]);
  storyBar();
}
const fresh = s => Date.now() - new Date(s.created_at) < 86400000;
const ava = p => photo(p) || esc(p.name[0].toUpperCase());
function storyBar() {
  document.querySelector('.view .stories')?.remove();
  const el = $('.view .list'); if (!el || S.tab !== 'chats' || S.q || S.archive) return;
  const owners = [...new Set(STORIES.filter(s => fresh(s) && s.owner !== me.id).map(s => s.owner))];
  const item = (id, ring, name, inner) => `<button type="button" data-st="${esc(id)}"><span class="ring ${ring}"><span class="c${hue(id)}">${inner}</span></span><small>${esc(name)}</small></button>`;
  const p = S.people[me.id]; if (!p) return;
  const mine = STORIES.some(s => s.owner === me.id && fresh(s));
  el.insertAdjacentHTML('beforebegin', `<div class="stories">${item(me.id, mine ? 'new' : '', 'Моя история', mine ? ava(p) : '+')}${owners.map(o => { const q = S.people[o]; return q ? item(o, STORIES.some(s => s.owner === o && fresh(s) && !SEEN.some(v => v.story_id === s.id && v.viewer === me.id)) ? 'new' : '', q.name, ava(q)) : ''; }).join('')}</div>`);
  document.querySelectorAll('.stories [data-st]').forEach(b => b.onclick = () => {
    const id = b.dataset.st;
    if (id !== me.id) return storyShow(STORIES.filter(s => s.owner === id && fresh(s)), 0);
    const live = STORIES.filter(s => s.owner === me.id && fresh(s));
    const m = sheet('Моя история', `<div class="group"><button class="set" data-k="add">Новая история</button>${live.length ? '<button class="set" data-k="see">Смотреть</button>' : ''}<button class="set" data-k="old">Архив историй</button></div>`);
    m.querySelectorAll('[data-k]').forEach(k => k.onclick = () => {
      closeModal();
      if (k.dataset.k === 'add') pickFiles('image/*,video/mp4,video/webm', false, f => f[0] && storyNew(f[0]));
      if (k.dataset.k === 'see') storyShow(live, 0);
      if (k.dataset.k === 'old') storyArchive();
    });
  });
}
function storyNew(file) {
  const ids = contactIds();
  const el = modal('Новая история', `<input maxlength="200" placeholder="Подпись"><div class="cap">Отметить друзей</div><div class="group">${ids.map(i => `<label class="set"><span class="grow">${esc(S.people[i].name)}</span><input type="checkbox" value="${esc(i)}"></label>`).join('') || '<p class="mut">Пока нет контактов</p>'}</div><button class="btn">Опубликовать</button>`);
  const btn = el.querySelector('.btn');
  btn.onclick = async () => {
    const video = file.type.startsWith('video/');
    if (video && file.size > 20 * 1024 * 1024) return toast('Видео больше 20 МБ');
    btn.disabled = true;
    const blob = video ? file : await shrinkImg(file);
    const path = `${me.id}/story/${Date.now()}.${video ? (file.type === 'video/webm' ? 'webm' : 'mp4') : 'jpg'}`;
    const up = await db.storage.from('media').upload(path, blob, {contentType: video ? file.type : 'image/jpeg'});
    const r = up.error ? up : await db.from('stories').insert({path, video, caption: el.querySelector('input').value.trim() || null, mentions: [...el.querySelectorAll(':checked')].map(x => x.value).slice(0, 10)});
    if (r.error) { btn.disabled = false; return toast(nErr(r.error)); }
    closeModal(); toast('История опубликована'); storiesLoad();
  };
}
async function storyShow(items, i) {
  document.querySelector('.story')?.remove();
  const s = items[i]; if (!s) return storiesLoad();
  const own = s.owner === me.id, url = await signUrl(s.path);
  if (!own && !SEEN.some(v => v.story_id === s.id && v.viewer === me.id)) { await db.from('story_views').insert({story_id: s.id}); SEEN.push({story_id: s.id, viewer: me.id}); }
  const views = own ? SEEN.filter(v => v.story_id === s.id) : [];
  if (own) await people(views.map(v => v.viewer));
  const el = document.createElement('div'); el.className = 'story';
  el.innerHTML = `<div class="prog">${items.map((_, n) => `<i class="${n <= i ? 'on' : ''}"></i>`).join('')}</div>
    <div class="row"><b class="grow">${esc(S.people[s.owner]?.name || '')}<div class="mut">${day(s.created_at)}, ${hm(s.created_at)}</div></b><button class="ib" data-x aria-label="Закрыть">✕</button></div>
    <div class="media">${s.video ? `<video src="${esc(url)}" autoplay playsinline></video>` : `<img src="${esc(url)}" alt="История">`}</div>
    ${s.caption ? `<p>${esc(s.caption)}</p>` : ''}${s.mentions?.length ? `<p class="mut">Отмечены: ${s.mentions.map(m => esc(S.people[m]?.name || 'друг')).join(', ')}</p>` : ''}
    ${own ? `<div class="row"><button class="btn soft grow" data-v>👁 ${views.length} ${views.filter(v => v.emoji).map(v => v.emoji).join('')}</button><button class="btn soft" data-del>Удалить</button></div>` : `<div class="emojis">${['❤️', '🔥', '👍', '😂', '😮', '👏'].map(e => `<button type="button" data-e="${e}">${e}</button>`).join('')}</div>`}`;
  document.body.append(el);
  el.querySelector('[data-x]').onclick = () => { el.remove(); storiesLoad(); };
  el.querySelector('.media').onclick = e => storyShow(items, e.clientX < innerWidth / 3 ? Math.max(0, i - 1) : i + 1);
  el.querySelectorAll('[data-e]').forEach(b => b.onclick = async () => { const r = await db.from('story_views').update({emoji: b.dataset.e}).eq('story_id', s.id).eq('viewer', me.id); toast(r.error ? nErr(r.error) : 'Реакция отправлена'); });
  const v = el.querySelector('[data-v]');
  if (v) v.onclick = () => { el.remove(); modal('Просмотры: ' + views.length, `<div class="group">${views.map(x => `<div class="set"><span class="grow">${esc(S.people[x.viewer]?.name || '—')}</span>${esc(x.emoji || '')}</div>`).join('') || '<p class="mut">Пока никто не смотрел</p>'}</div>`); };
  const d = el.querySelector('[data-del]');
  if (d) d.onclick = async () => { await db.from('stories').delete().eq('id', s.id); db.storage.from('media').remove([s.path]); el.remove(); STORIES = STORIES.filter(x => x.id !== s.id); storiesLoad(); };
}
function storyArchive() {
  const mine = STORIES.filter(s => s.owner === me.id).reverse();
  const el = modal('Архив историй', `<div class="group">${mine.map((s, i) => `<button class="set" data-i="${i}"><span class="grow">${s.video ? '🎬' : '🖼'} ${esc(s.caption || 'История')}</span><span class="mut">${day(s.created_at)}</span></button>`).join('') || '<p class="mut">Пока пусто</p>'}</div>`);
  el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { closeModal(); storyShow([mine[+b.dataset.i]], 0); });
}

/* ---------- QR-код профиля ---------- */
async function qrWindow(p) {
  const link = location.origin + location.pathname + '?u=' + p.username;
  if (!window.qrcode) await new Promise(done => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'; s.onload = s.onerror = done; document.head.append(s); });
  if (!window.qrcode) return toast('Нет связи, попробуйте позже');
  const q = qrcode(0, 'M'); q.addData(link); q.make();
  const el = sheet('QR-код', `<div class="qr">${q.createSvgTag({cellSize: 6, margin: 12, scalable: true})}</div><h2 class="center-text">@${esc(p.username)}</h2><button class="btn">Скопировать ссылку</button>`);
  el.querySelector('.btn').onclick = () => navigator.clipboard?.writeText(link).then(() => toast('Скопировано')).catch(() => toast(link));
}
const nProfile = profile;
profile = async id => {
  await nProfile(id);
  const box = document.querySelector('#modal .ucard')?.nextElementSibling, p = S.people[id];
  if (!box || !p) return;
  box.insertAdjacentHTML('beforeend', '<button type="button" class="link" data-qr>QR-код профиля</button>');
  box.querySelector('[data-qr]').onclick = () => qrWindow(p);
};
const wantUser = new URLSearchParams(location.search).get('u');
if (wantUser) sessionStorage.setItem('vigram.u', wantUser);

/* ---------- несколько аккаунтов ---------- */
const accounts = () => { try { return JSON.parse(store('vigram.accounts') || '[]'); } catch (e) { return []; } };
async function accountRemember() {
  const s = (await db.auth.getSession?.())?.data?.session; if (!s || !me) return;
  const rest = accounts().filter(a => a.id !== s.user.id);
  store('vigram.accounts', JSON.stringify([...rest, {id: s.user.id, name: S.people[s.user.id]?.name || s.user.email, a: s.access_token, r: s.refresh_token}]));
}
const dropSession = () => Object.keys(localStorage).filter(k => k.startsWith('sb-')).forEach(k => localStorage.removeItem(k));
async function accountsWindow() {
  await accountRemember();
  const el = modal('Аккаунты', `<div class="group">${accounts().map(a => `<button class="set" data-a="${esc(a.id)}"><span class="grow">${esc(a.name)}</span>${a.id === me.id ? '✓' : ''}</button>`).join('')}</div><button class="btn">Добавить аккаунт</button>`);
  el.querySelector('.btn').onclick = () => { dropSession(); location.reload(); };
  el.querySelectorAll('[data-a]').forEach(b => b.onclick = async () => {
    const a = accounts().find(x => x.id === b.dataset.a); if (a.id === me.id) return closeModal();
    const {error} = await db.auth.setSession({access_token: a.a, refresh_token: a.r});
    if (error) { store('vigram.accounts', JSON.stringify(accounts().filter(x => x.id !== a.id))); return toast('Войдите в этот аккаунт заново'); }
    location.reload();
  });
}
document.addEventListener('click', e => { if (e.target.closest('[data-act="out"]') && me) store('vigram.accounts', JSON.stringify(accounts().filter(a => a.id !== me.id))); }, true);
const nView = view;
view = () => {
  nView();
  if (S.tab === 'chats') storyBar();
  const acc = S.tab === 'settings' && document.querySelector('.view [data-act=account]');
  if (acc) {
    acc.closest('.group').insertAdjacentHTML('beforeend', sqRow('acc', '#8b5cf6', 'contacts', 'Аккаунты') + sqRow('qr', '#2bb5c9', 'device', 'Мой QR-код'));
    document.querySelector('.view [data-k=acc]').onclick = accountsWindow;
    document.querySelector('.view [data-k=qr]').onclick = () => qrWindow(S.people[me.id]);
  }
};

/* ---------- запуск ---------- */
let started = null, beats = 0;
async function beat() {
  if (!me || document.hidden) return;
  const r = await db.rpc('tick');
  const gone = S.msgs.filter(m => m.expires_at && new Date(m.expires_at) < Date.now());
  if (gone.length) { S.msgs = S.msgs.filter(m => !gone.includes(m)); feed(); list(); }
  if (!r.error && ++beats % 3 === 0) storiesLoad();
  accountRemember();
}
setInterval(beat, 20000);
const nBoot = setInterval(async () => {
  if (!me) { started = null; return; }
  if (started === me.id || !S.people[me.id] || !document.querySelector('.view')) return;
  started = me.id; beat(); storiesLoad(); accountRemember(); view();
  const u = sessionStorage.getItem('vigram.u');
  if (u) {
    sessionStorage.removeItem('vigram.u'); history.replaceState(null, '', location.pathname);
    const {data} = await db.from('profiles').select('*').eq('username', u);
    if (data?.[0]) { S.people[data[0].id] = data[0]; profile(data[0].id); }
  }
}, 500);
