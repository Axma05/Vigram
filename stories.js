/* истории и публикации как в Telegram; ссылки Vigram внутри чата */
const xs = e => /schema cache|does not exist|pinned|viewed_at|Could not find/.test(e.message) ? 'Сначала выполните stage21.sql в Supabase' : nErr(e);
const viewsOf = s => SEEN.filter(v => v.story_id === s.id && v.viewer !== s.owner);
const storyWhen = s => { const m = Math.round((Date.now() - new Date(s.created_at)) / 60000); return m < 1 ? 'только что' : m < 60 ? m + ' мин. назад' : `${day(s.created_at)} в ${hm(s.created_at)}`; };
const pickStory = () => pickFiles('image/*,video/mp4,video/webm', false, f => f[0] && storyNew(f[0]));

storyBar = () => {
  document.querySelector('.view .stories')?.remove();
  const top = $('.view .top'); if (!top || !me || S.tab !== 'chats' || S.q || S.archive) return;
  const p = S.people[me.id]; if (!p) return;
  const unseen = o => STORIES.some(s => s.owner === o && fresh(s) && !SEEN.some(v => v.story_id === s.id && v.viewer === me.id));
  const owners = [...new Set(STORIES.filter(s => fresh(s) && s.owner !== me.id).map(s => s.owner))].sort((a, b) => unseen(b) - unseen(a));
  const mine = STORIES.filter(s => s.owner === me.id && fresh(s));
  const item = (id, cls, ring, name, extra_) => { const q = S.people[id]; return q ? `<button type="button" class="${cls}" data-st="${esc(id)}"><span class="ring ${ring}"><span class="c${hue(id)}">${ava(q)}</span></span>${extra_}<small>${esc(name)}</small></button>` : ''; };
  (top.parentElement.classList.contains('top') ? top.parentElement : top).insertAdjacentHTML('afterend', `<div class="stories">${item(me.id, 'mine', mine.length ? 'new' : '', 'Моя история', '<i class="plus" data-add>+</i>')}${owners.map(o => item(o, '', unseen(o) ? 'new' : '', S.people[o]?.name || '', '')).join('')}</div>`);
  document.querySelectorAll('.stories [data-st]').forEach(b => b.onclick = e => {
    const id = b.dataset.st;
    const live = STORIES.filter(s => s.owner === id && fresh(s));
    if (e.target.closest('[data-add]') || !live.length) return pickStory();
    const first = id === me.id ? -1 : live.findIndex(s => !SEEN.some(v => v.story_id === s.id && v.viewer === me.id));
    storyShow(live, Math.max(0, first));
  });
};

storyNew = file => {
  const ids = contactIds(), video = file.type.startsWith('video/'), src = URL.createObjectURL(file);
  const el = modal('Новая история', `${video ? `<video class="full" src="${src}" controls playsinline></video>` : `<img class="full" src="${src}" alt="">`}<input maxlength="200" placeholder="Подпись">
    <label class="set"><span class="grow">Оставить в профиле после 24 часов</span><input type="checkbox" id="pin" checked></label>
    <div class="cap">Отметить друзей</div><div class="group">${ids.map(i => `<label class="set"><span class="grow">${esc(S.people[i].name)}</span><input type="checkbox" class="men" value="${esc(i)}"></label>`).join('') || '<p class="mut">Пока нет контактов</p>'}</div><button class="btn">Опубликовать</button>`);
  const btn = el.querySelector('.btn');
  btn.onclick = async () => {
    if (video && file.size > 20 * 1024 * 1024) return toast('Видео больше 20 МБ');
    btn.disabled = true; btn.textContent = 'Загрузка…';
    const fail_ = e => { btn.disabled = false; btn.textContent = 'Опубликовать'; toast(xs(e)); };
    let blob;
    try { blob = video ? file : await shrinkImg(file); } catch (e) { return fail_({message: 'Не удалось открыть фото'}); }
    const path = `${me.id}/story/${Date.now()}.${video ? (file.type === 'video/webm' ? 'webm' : 'mp4') : 'jpg'}`;
    const up = await db.storage.from('media').upload(path, blob, {contentType: video ? file.type : 'image/jpeg'});
    if (up.error) return fail_(up.error);
    const row = {path, video, caption: el.querySelector('input').value.trim() || null, mentions: [...el.querySelectorAll('.men:checked')].map(x => x.value).slice(0, 10)};
    let r = await db.from('stories').insert({...row, pinned: el.querySelector('#pin').checked});
    if (r.error && /pinned|schema cache/.test(r.error.message)) r = await db.from('stories').insert(row);
    if (r.error) return fail_(r.error);
    URL.revokeObjectURL(src); closeModal(); toast('История опубликована'); await storiesLoad(); view();
  };
};

let storyTimer = null;
const storyClose = () => { clearInterval(storyTimer); document.querySelector('.story')?.remove(); };
storyShow = async (items, i) => {
  storyClose();
  const s = items[i]; if (!s) { await storiesLoad(); return; }
  const own = s.owner === me.id, p = S.people[s.owner];
  const el = document.createElement('div'); el.className = 'story';
  const views = own ? viewsOf(s) : [], liked = !own && SEEN.some(v => v.story_id === s.id && v.viewer === me.id && v.emoji);
  el.innerHTML = `<div class="prog">${items.map((_, n) => `<i><b style="width:${n < i ? 100 : 0}%"></b></i>`).join('')}</div>
    <div class="shead">${p ? avatar(p, true) : ''}<div class="grow cut"><b>${own ? 'Моя история' : esc(p?.name || '')} ${items.length > 1 ? `<span class="mut">${i + 1}/${items.length}</span>` : ''}</b><small>${storyWhen(s)}</small></div>${own ? `<button class="ib" data-menu aria-label="Меню">${vi(V.dots)}</button>` : ''}<button class="ib" data-x aria-label="Закрыть">${vi(V.x)}</button></div>
    <div class="media wait"></div>
    ${s.caption ? `<div class="cap_">${esc(s.caption)}</div>` : ''}${s.mentions?.length ? `<div class="cap_ mut">Отмечены: ${s.mentions.map(m => esc(S.people[m]?.name || 'друг')).join(', ')}</div>` : ''}
    <div class="sfoot">${own ? `<button type="button" data-v>${views.length} ${views.length % 10 === 1 && views.length % 100 !== 11 ? 'просмотр' : [2, 3, 4].includes(views.length % 10) && ![12, 13, 14].includes(views.length % 100) ? 'просмотра' : 'просмотров'} ❤️ ${views.filter(v => v.emoji).length}</button>` : `<input maxlength="500" placeholder="Ответить…"><button type="button" class="heart ${liked ? '' : 'off'}" data-like aria-label="Нравится">❤️</button>`}</div>`;
  document.body.append(el);
  let done = 0, paused = false, vid = null;
  const bar = el.querySelectorAll('.prog b')[i], media = el.querySelector('.media');
  const pause = on => { paused = on; if (vid) on ? vid.pause() : vid.play().catch(() => {}); };
  el.querySelector('[data-x]').onclick = () => { storyClose(); storiesLoad(); };
  let down = 0;
  media.onpointerdown = () => { down = Date.now(); pause(true); };
  media.onpointerup = e => { pause(false); if (Date.now() - down < 250) storyShow(items, e.clientX < innerWidth / 3 ? Math.max(0, i - 1) : i + 1); };
  media.onpointercancel = () => pause(false);
  const input = el.querySelector('input');
  if (input) {
    input.onfocus = () => pause(true); input.onblur = () => pause(false);
    input.onkeydown = async e => {
      const t = input.value.trim(); if (e.key !== 'Enter' || !t) return;
      const r = await db.from('messages').insert({recipient: s.owner, body: '📸 Ответ на историю: ' + t});
      input.value = ''; input.blur(); toast(r.error ? r.error.message : 'Ответ отправлен');
    };
    el.querySelector('[data-like]').onclick = async e => {
      const b = e.currentTarget, on = b.classList.contains('off');
      const r = await db.from('story_views').update({emoji: on ? '❤️' : null}).eq('story_id', s.id).eq('viewer', me.id);
      if (r.error) return toast(xs(r.error));
      b.classList.toggle('off', !on); const v = SEEN.find(x => x.story_id === s.id && x.viewer === me.id); if (v) v.emoji = on ? '❤️' : null;
    };
  }
  const v = el.querySelector('[data-v]');
  if (v) v.onclick = async () => {
    pause(true); await people(views.map(x => x.viewer));
    const m = sheet('Просмотревшие', views.map(x => { const q = S.people[x.viewer]; return q ? `<button type="button" class="viewer" data-who="${esc(x.viewer)}">${avatar(q, true)}<span class="grow cut"><b>${esc(q.name)}</b><div class="mut">${x.viewed_at ? `${day(x.viewed_at)} в ${hm(x.viewed_at)}` : ''}</div></span><span>${esc(x.emoji || '')}</span></button>` : ''; }).join('') || '<p class="mut center-text">Пока никто не смотрел</p>');
    m.style.zIndex = 95;
    m.querySelectorAll('[data-who]').forEach(b => b.onclick = () => { storyClose(); profile(b.dataset.who); });
    const watch = setInterval(() => { if (!m.isConnected) { clearInterval(watch); pause(false); } }, 300);
  };
  const menu = el.querySelector('[data-menu]');
  if (menu) menu.onclick = () => {
    pause(true);
    const m = sheet('История', `<div class="group"><button class="set" data-k="pin">${s.pinned ? 'Убрать из профиля' : 'Добавить в профиль'}</button><button class="set red" data-k="del">Удалить</button></div>`);
    m.style.zIndex = 95;
    m.querySelector('[data-k=pin]').onclick = async () => { const r = await db.from('stories').update({pinned: !s.pinned}).eq('id', s.id); if (r.error) return toast(xs(r.error)); s.pinned = !s.pinned; closeModal(); toast('Готово'); pause(false); view(); };
    m.querySelector('[data-k=del]').onclick = async () => { const r = await db.from('stories').delete().eq('id', s.id); if (r.error) return toast(xs(r.error)); db.storage.from('media').remove([s.path]); closeModal(); storyClose(); STORIES = STORIES.filter(x => x.id !== s.id); await storiesLoad(); view(); };
    const watch = setInterval(() => { if (!m.isConnected) { clearInterval(watch); pause(false); } }, 300);
  };
  const url = await signUrl(s.path);
  if (!el.isConnected) return;
  media.innerHTML = s.video ? `<video src="${esc(url)}" autoplay playsinline></video>` : `<img src="${esc(url)}" alt="История">`;
  vid = media.querySelector('video');
  let ready = false;
  const go = () => { ready = true; media.classList.remove('wait'); if (paused && vid) vid.pause(); };
  if (vid) vid.onplaying = go; else media.querySelector('img').onload = go;
  setTimeout(go, 8000);
  if (!own && !SEEN.some(x => x.story_id === s.id && x.viewer === me.id)) { SEEN.push({story_id: s.id, viewer: me.id}); db.from('story_views').insert({story_id: s.id}).then(() => {}); }
  storyTimer = setInterval(() => {
    if (!el.isConnected) return clearInterval(storyTimer);
    if (!ready || paused) return;
    done = vid ? (vid.currentTime / (vid.duration || 30)) * 100 : done + 100 / 120;
    bar.style.width = Math.min(100, done) + '%';
    if (done >= 100 || vid?.ended) storyShow(items, i + 1);
  }, 50);
};

/* ---------- публикации в профиле ---------- */
async function pubGrid(box, owner) {
  const own = owner === me.id;
  await storiesLoad();
  if (!box.isConnected) return;
  let tab = 'pub';
  const draw = async () => {
    const list_ = STORIES.filter(s => s.owner === owner && (tab === 'all' || s.pinned || (!own && fresh(s)))).reverse();
    box.innerHTML = `${own ? `<div class="chips"><button type="button" data-t="pub" class="${tab === 'pub' ? 'on' : ''}">Публикации</button><button type="button" data-t="all" class="${tab === 'all' ? 'on' : ''}">Архив публикаций</button></div>` : list_.length ? '<div class="chips"><span>Публикации</span></div>' : ''}
      <div class="pubs">${list_.map((s, n) => `<button type="button" data-n="${n}"><span>${own ? viewsOf(s).length + ' 👁' : ''}</span></button>`).join('')}</div>${own && !list_.length ? '<p class="mut center-text">Пока пусто</p>' : ''}${own ? '<button type="button" class="pubadd">Добавить</button>' : ''}`;
    box.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); });
    const add = box.querySelector('.pubadd'); if (add) add.onclick = pickStory;
    const cells = box.querySelectorAll('[data-n]');
    cells.forEach(b => b.onclick = () => storyShow(list_, +b.dataset.n));
    for (const [n, s] of list_.entries()) {
      const url = await signUrl(s.path);
      if (url && cells[n]?.isConnected) cells[n].insertAdjacentHTML('afterbegin', s.video ? `<video src="${esc(url)}#t=0.1" muted preload="metadata"></video>` : `<img src="${esc(url)}" alt="История">`);
    }
  };
  draw();
}
const sView = view;
view = () => {
  sView();
  const host = $('.view .scroll') || $('.view .list');
  if (S.tab !== 'profile' || !host || !me || !S.people[me.id]) return;
  const box = document.createElement('div'); host.append(box); pubGrid(box, me.id);
  host.insertAdjacentHTML('afterbegin', `<button type="button" class="qrtop" aria-label="QR-код">${vi(V.qr)}</button>`);
  host.querySelector('.qrtop').onclick = () => qrWindow(S.people[me.id]);
};
const sProfile = profile;
profile = async id => {
  await sProfile(id);
  if (id === me.id) return;
  const pad = document.querySelector('#modal .pad'); if (!pad) return;
  const box = document.createElement('div'); pad.append(box); pubGrid(box, id);
};

/* ---------- свои ссылки не показываем адресом сайта ---------- */
const ownLink = /^(https?:\/\/[^\s]+)\?(join|chat|u)=([\w%-]+)$/;
const isOwn = t => { const m = String(t).trim().match(ownLink); return m && m[1] === location.origin + location.pathname ? m : null; };
const sContent = content;
content = m => {
  const l = !m.media && isOwn(m.body);
  return l ? `<span class="invite" role="button" data-kind="${l[2]}" data-code="${esc(l[3])}">${l[2] === 'u' ? 'Профиль в Vigram' : 'Приглашение в Vigram'}<small class="mut"> · открыть</small></span>` : sContent(m);
};
document.addEventListener('click', async e => {
  const a = e.target.closest?.('.invite'); if (!a) return;
  e.stopPropagation();
  const {kind, code} = a.dataset;
  if (kind === 'u') { const {data} = await db.from('profiles').select('*').eq('username', code); if (data?.[0]) { S.people[data[0].id] = data[0]; profile(data[0].id); } return; }
  if (kind === 'join') { const r = await db.rpc('join_invite', {k: code}); if (r.error) return toast(gErr(r.error)); await groupsLoad(); return openGroup(r.data); }
  const {data} = await db.from('chats').select('*').eq('username', code); const c = data?.[0]; if (!c) return toast('Чат не найден');
  if (!gById(c.id)) { const r = await db.rpc('join_chat', {c: c.id}); if (r.error) return toast(gErr(r.error)); await groupsLoad(); }
  openGroup(c.id);
}, true);
const sList = list;
list = () => {
  sList();
  document.querySelectorAll('.view .list .cut.mut').forEach(x => { if (x.textContent.includes(location.origin + location.pathname + '?')) x.textContent = 'Ссылка Vigram'; });
};
