/* Группы и каналы. Использует функции из app.js */
const G = {chats: [], roles: {}, last: {}, posts: [], found: [], reply: null, edit: null, channel: null, ready: false};
const gErr = e => /chats|members|posts|create_chat|schema cache|does not exist/.test(e.message) && !/duplicate|violates/.test(e.message) ? 'Сначала выполните stage10.sql в Supabase'
  : /chats_username_key/.test(e.message) ? 'Такой адрес уже занят' : /username_check/.test(e.message) ? 'Адрес: от 4 символов, латиница, цифры и _' : /row-level security/.test(e.message) ? 'Нет доступа' : e.message;
const gById = id => G.chats.find(c => c.id === id);
const gAv = (c, big) => `<span class="av c${c.id % 7} ${big ? 'lg' : ''}">${c.kind === 'channel' ? '📢' : '👥'}</span>`;
const gBoss = id => ['owner', 'admin'].includes(G.roles[id]);

async function groupsLoad() {
  if (!me) return;
  const m = await db.from('members').select('*').eq('user_id', me.id);
  if (m.error) return;
  G.ready = true;
  G.roles = Object.fromEntries(m.data.map(x => [x.chat_id, x.role]));
  const ids = m.data.map(x => x.chat_id);
  if (ids.length) {
    const c = await db.from('chats').select('*').in('id', ids);
    G.chats = c.data || [];
    const p = await db.from('posts').select('*').in('chat_id', ids).order('id', {ascending: false}).limit(200);
    G.last = {}; (p.data || []).forEach(x => G.last[x.chat_id] ||= x);
  } else G.chats = [];
  if (S.group && !gById(S.group)) { S.group = null; chat(); }
  list();
}
async function postsLoad(down) {
  const id = S.group; if (!id) return;
  const {data, error} = await db.from('posts').select('*').eq('chat_id', id).order('id', {ascending: false}).limit(300);
  if (error || S.group !== id) return;
  const rows = data.reverse();
  await people([...new Set(rows.map(x => x.sender))]);
  await loadMedia(rows);
  G.posts = rows;
  if (rows.length) G.last[id] = rows[rows.length - 1];
  groupFeed(down); list();
}
function groupsStart() {
  groupsStop();
  G.channel = db.channel('groups-' + me.id)
    .on('postgres_changes', {event: '*', schema: 'public', table: 'posts'}, p => { if (S.group && (p.eventType === 'DELETE' || p.new.chat_id === S.group)) postsLoad(); else groupsLoad(); })
    .on('postgres_changes', {event: '*', schema: 'public', table: 'members'}, () => groupsLoad())
    .subscribe(s => { if (s === 'SUBSCRIBED') { groupsLoad(); postsLoad(); } });
  groupsLoad();
}
function groupsStop() {
  if (G.channel) db.removeChannel(G.channel);
  Object.assign(G, {chats: [], roles: {}, last: {}, posts: [], found: [], channel: null, ready: false});
  S.group = null;
}
function openGroup(id) {
  closeModal(); stopRecord(false);
  S.peer = null; S.group = id; G.posts = []; G.reply = G.edit = null;
  chat(); list(); postsLoad(true);
}

/* строки групп в списке чатов */
function groupList(el) {
  if (!el || S.tab !== 'chats' || S.archive) return;
  const head = document.querySelector('.view .top');
  if (head && !head.querySelector('.newchat')) {
    head.insertAdjacentHTML('beforeend', '<button type="button" class="ib newchat" aria-label="Создать группу или канал">✚</button>');
    head.querySelector('.newchat').onclick = newChatWindow;
  }
  const row = (c, sub) => `<button class="item ${S.group === c.id ? 'on' : ''}" data-g="${c.id}">${gAv(c)}<span class="grow"><div class="row"><b class="cut grow">${esc(c.title)}</b><span class="mut">${G.last[c.id] && !S.q ? hm(G.last[c.id].created_at) : ''}</span></div><div class="cut mut">${esc(sub)}</div></span></button>`;
  const q = S.q;
  const mine = G.chats.filter(c => !q || c.title.toLowerCase().includes(q) || c.username?.startsWith(q))
    .sort((a, b) => new Date(G.last[b.id]?.created_at || b.created_at) - new Date(G.last[a.id]?.created_at || a.created_at));
  const draw = found => {
    el.querySelectorAll('[data-g]').forEach(x => x.remove());
    const html = mine.map(c => row(c, q && c.username ? '@' + c.username : preview(G.last[c.id]?.body) || (c.kind === 'channel' ? 'Канал создан' : 'Группа создана'))).join('')
      + found.map(c => row(c, (c.kind === 'channel' ? 'Канал · @' : 'Группа · @') + c.username)).join('');
    if (!html) return;
    el.querySelector('p.mut')?.remove();
    el.insertAdjacentHTML('afterbegin', html);
    el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => {
      const c = found.find(x => x.id === +b.dataset.g);
      c ? previewChat(c) : openGroup(+b.dataset.g);
    });
  };
  draw([]);
  if (q && G.ready) db.from('chats').select('*').ilike('username', q.replace(/_/g, '\\_') + '%').limit(10)
    .then(r => { if (S.q === q) draw((r.data || []).filter(c => !G.roles[c.id])); });
}
function previewChat(c) {
  const el = modal(c.kind === 'channel' ? 'Канал' : 'Группа', `<div class="center-text hero">${gAv(c, true)}<h2>${esc(c.title)}</h2><div class="mut">@${esc(c.username)}</div></div><button class="btn">${c.kind === 'channel' ? 'Подписаться' : 'Вступить'}</button>`);
  el.querySelector('.btn').onclick = async () => {
    const {error} = await db.rpc('join_chat', {c: c.id});
    if (error) return toast(gErr(error));
    S.q = ''; await groupsLoad(); view(); openGroup(c.id);
  };
}
function newChatWindow() {
  const ids = contactIds();
  const el = modal('Создать', `<div class="chips"><button class="on" data-k="group">Группа</button><button data-k="channel">Канал</button></div>
    <div class="cap">Название</div><input id="gt" maxlength="64" placeholder="Как назовём?">
    <div class="cap">Публичный адрес (необязательно)</div><input id="gu" maxlength="32" autocapitalize="off" placeholder="например my_group">
    <div class="mut">С адресом любой сможет найти и вступить. Без адреса вход только по приглашению.</div>
    <div class="cap">Участники</div><div class="group">${ids.map(i => `<label class="set">${avatar(S.people[i])}<span class="grow">${esc(S.people[i].name)}</span><input type="checkbox" value="${esc(i)}"></label>`).join('') || '<p class="mut center-text">Добавить людей можно потом</p>'}</div>
    <button class="btn" id="make">Создать</button>`);
  let kind = 'group';
  el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k; el.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', x === b)); });
  const make = el.querySelector('#make');
  make.onclick = async () => {
    const name = el.querySelector('#gt').value.trim();
    if (!name) return toast('Введите название');
    make.disabled = true;
    const {data, error} = await db.rpc('create_chat', {k: kind, name, uname: el.querySelector('#gu').value.trim() || null, people: [...el.querySelectorAll('input:checked')].map(x => x.value)});
    if (error) { make.disabled = false; return toast(gErr(error)); }
    await groupsLoad(); openGroup(data);
  };
}

/* экран группы */
function groupChat() {
  const el = $('.chat'), c = gById(S.group);
  if (!c) { S.group = null; return chat(); }
  $('.app').classList.add('open');
  const canWrite = c.kind === 'group' || gBoss(c.id);
  el.innerHTML = `<div class="bar"><button class="back" aria-label="Назад">←</button><button class="row grow who">${gAv(c)}<span class="grow"><b>${esc(c.title)}</b><div class="mut">${c.kind === 'channel' ? 'канал' : 'группа'} · нажмите, чтобы открыть</div></span></button></div>
    <div class="feed"></div><div id="extra"></div>${canWrite ? `<form class="compose"><div class="pill"><button type="button" class="ci smile" aria-label="Смайлики">${IC.smile}</button><textarea rows="1" maxlength="4000" placeholder="Сообщение"></textarea><label class="ci clip" aria-label="Фото, видео или файл">${IC.clip}<input type="file" hidden></label></div><button class="btn send" aria-label="Отправить">${IC.mic}${IC.plane}</button><div class="picker" hidden>${'😀 😂 🤣 😊 😍 😘 😎 🤔 😅 😢 😭 😡 👍 👎 👏 🙏 🤝 💪 🔥 ❤️ 💔 🎉 🎁 ✨'.split(' ').map(e => `<button type="button">${e}</button>`).join('')}</div></form>` : '<div class="mut center-text readonly">Писать в канал могут только администраторы</div>'}`;
  el.querySelector('.back').onclick = () => { stopRecord(false); S.group = null; chat(); list(); };
  el.querySelector('.who').onclick = () => groupInfo(c.id);
  if (canWrite) {
    const box = $('textarea'), picker = $('.picker');
    $('form').onsubmit = e => { e.preventDefault(); box.value.trim() ? groupSend() : record(); };
    box.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(pointer: fine)').matches) { e.preventDefault(); $('form').requestSubmit(); } };
    box.onfocus = () => { picker.hidden = true; };
    stickerPicker(picker);
    $('.smile').onclick = () => { picker.hidden = !picker.hidden; };
    picker.onclick = e => { if (e.target.tagName === 'BUTTON') box.setRangeText(e.target.textContent, box.selectionStart, box.selectionEnd, 'end'); };
    $('.clip input').onchange = e => { if (e.target.files[0]) pickFile(e.target.files[0]); e.target.value = ''; };
  }
  groupFeed(true);
}
function groupFeed(down) {
  const el = $('.feed'), c = gById(S.group); if (!el || !c) return;
  const stick = down || el.scrollHeight - el.scrollTop - el.clientHeight < 100;
  let prevDay = '';
  el.innerHTML = G.posts.map((m, i) => {
    const out = m.sender === me.id && c.kind === 'group', d = day(m.created_at), q = m.reply_to && G.posts.find(x => x.id === m.reply_to);
    const sep = d !== prevDay ? `<div class="day">${d}</div>` : ''; prevDay = d;
    const next = G.posts[i + 1], end = !next || next.sender !== m.sender || day(next.created_at) !== d;
    const who = out ? '' : c.kind === 'channel' ? c.title : S.people[m.sender]?.name || 'Участник';
    return sep + `<div role="button" tabindex="0" class="msg ${out ? 'out' : ''} ${end ? 'end' : ''}" data-id="${m.id}">${who ? `<b class="author">${esc(who)}</b>` : ''}${q ? `<span class="quote cut">${esc(q.body.slice(0, 80))}</span>` : ''}${content(m)}<span class="meta">${m.edited_at ? 'изменено ' : ''}${hm(m.created_at)}</span>${end ? tail : ''}</div>`;
  }).join('') || '<p class="mut center-text">Пока нет сообщений</p>';
  el.querySelectorAll('.msg').forEach(b => b.onclick = e => {
    if (e.target.closest('video, a.file')) return;
    const play = e.target.closest('[data-play]');
    if (play) return togglePlay(play.dataset.play);
    if (e.target.matches('img.photo')) return viewPhoto(e.target.src);
    postMenu(G.posts.find(x => x.id === +b.dataset.id));
  });
  if (stick) el.scrollTop = el.scrollHeight;
}
function postBar() {
  const el = $('#extra'), m = G.posts.find(x => x.id === (G.edit || G.reply));
  $('.compose')?.classList.toggle('editing', !!G.edit);
  el.innerHTML = m ? `<div class="ctx">${MI[G.edit ? 'edit' : 'reply']}<div class="grow cut"><b>${G.edit ? 'Редактирование' : 'Ответ'}</b><div class="mut cut">${esc(m.body)}</div></div><button type="button" aria-label="Отмена">✕</button></div>` : '';
  if (m) el.querySelector('button').onclick = () => { if (G.edit) $('textarea').value = ''; G.edit = G.reply = null; postBar(); };
}
function postMenu(m) {
  if (!m) return;
  const own = m.sender === me.id, canWrite = !!$('.compose');
  const item = (a, t, red) => `<button class="set ${red ? 'red' : ''}" data-a="${a}">${t}</button>`;
  const el = modal('Сообщение', `<div class="group">${canWrite ? item('reply', 'Ответить') : ''}${m.media ? '' : item('copy', 'Копировать')}${own && !m.media && canWrite ? item('edit', 'Изменить') : ''}${own || gBoss(m.chat_id) ? item('del', 'Удалить у всех', true) : ''}</div>`, false);
  el.querySelectorAll('[data-a]').forEach(b => b.onclick = async () => {
    const a = b.dataset.a; closeModal();
    if (a === 'copy') navigator.clipboard?.writeText(m.body).then(() => toast('Скопировано')).catch(() => {});
    if (a === 'reply') { G.edit = null; G.reply = m.id; postBar(); $('textarea').focus(); }
    if (a === 'edit') { G.reply = null; G.edit = m.id; $('textarea').value = m.body; postBar(); $('textarea').focus(); }
    if (a === 'del') {
      const {error} = await db.from('posts').delete().eq('id', m.id);
      if (error) return toast(gErr(error));
      if (m.media && own) db.storage.from('media').remove([m.media]);
      postsLoad();
    }
  });
}
let posting = false;
async function groupSend() {
  const box = $('textarea'), body = box.value.trim(), id = S.group;
  if (!body || posting) return;
  posting = true;
  const {error} = G.edit ? await db.from('posts').update({body}).eq('id', G.edit) : await db.from('posts').insert({chat_id: id, body, reply_to: G.reply});
  posting = false;
  if (error) return toast(gErr(error));
  if (S.group === id) { box.value = ''; G.edit = G.reply = null; postBar(); postsLoad(true); }
}
async function groupUpload(chatId, blob, type, ext, duration, name) {
  const path = `${me.id}/g${chatId}/${Date.now()}.${ext}`;
  toast('Отправка…');
  const up = await db.storage.from('media').upload(path, blob, {contentType: blob.type.split(';')[0] || 'application/octet-stream'});
  if (up.error) return toast(needSql(up.error));
  const body = {image: '📷 Фото', voice: '🎤 Голосовое сообщение', video: '🎬 Видео'}[type] || name.slice(0, 200);
  const {error} = await db.from('posts').insert({chat_id: chatId, body, media: path, media_type: type, duration});
  if (error) { db.storage.from('media').remove([path]); return toast(gErr(error)); }
  document.getElementById('toast').hidden = true; postsLoad(true);
}
async function groupInfo(id) {
  const c = gById(id); if (!c) return;
  const {data, error} = await db.from('members').select('*').eq('chat_id', id);
  if (error) return toast(gErr(error));
  await people(data.map(x => x.user_id));
  const mine = G.roles[id], boss = gBoss(id), label = {owner: 'владелец', admin: 'админ', member: ''};
  const el = modal(c.kind === 'channel' ? 'Канал' : 'Группа', `<div class="center-text hero">${gAv(c, true)}<h2>${esc(c.title)}</h2><div class="mut">${c.username ? '@' + esc(c.username) : 'Закрытый: только по приглашению'}<br>Участников: ${data.length}</div></div>
    ${boss ? '<button class="btn" data-add>Добавить участника</button>' : ''}
    ${boss || c.kind === 'group' ? `<div class="group">${data.map(x => `<button class="item" data-u="${esc(x.user_id)}">${avatar(S.people[x.user_id])}<span class="grow cut"><b>${esc(S.people[x.user_id].name)}</b></span><span class="mut">${label[x.role]}</span></button>`).join('')}</div>` : ''}
    <button class="link red" data-leave>${mine === 'owner' ? 'Удалить навсегда' : 'Выйти'}</button>`);
  const act = async (fn, args, after) => { const {error} = await db.rpc(fn, args); if (error) return toast(gErr(error)); after(); };
  el.querySelector('[data-add]')?.addEventListener('click', () => addWindow(id, data.map(x => x.user_id)));
  el.querySelectorAll('[data-u]').forEach(b => b.onclick = () => {
    const x = data.find(y => y.user_id === b.dataset.u);
    if (x.user_id === me.id) return;
    const canRemove = x.role !== 'owner' && (mine === 'owner' || (mine === 'admin' && x.role === 'member'));
    const m = modal(S.people[x.user_id].name, `<div class="group"><button class="set" data-k="open">Профиль и личный чат</button>${mine === 'owner' ? `<button class="set" data-k="role">${x.role === 'admin' ? 'Снять админа' : 'Сделать админом'}</button>` : ''}${canRemove ? '<button class="set red" data-k="kick">Удалить из чата</button>' : ''}</div>`, false);
    m.querySelectorAll('[data-k]').forEach(k => k.onclick = () => {
      if (k.dataset.k === 'open') return openChat(x.user_id);
      if (k.dataset.k === 'role') return act('set_role', {c: id, who: x.user_id, r: x.role === 'admin' ? 'member' : 'admin'}, () => groupInfo(id));
      act('remove_member', {c: id, who: x.user_id}, () => groupInfo(id));
    });
  });
  el.querySelector('[data-leave]').onclick = async () => {
    if (!confirm(mine === 'owner' ? 'Удалить для всех участников? Вернуть будет нельзя.' : 'Выйти из чата?')) return;
    const r = mine === 'owner' ? await db.from('chats').delete().eq('id', id) : await db.rpc('remove_member', {c: id, who: me.id});
    if (r.error) return toast(gErr(r.error));
    closeModal(); S.group = null; chat(); groupsLoad();
  };
}
function addWindow(id, have) {
  const el = modal('Добавить участника', `<input id="au" autocapitalize="off" placeholder="Поиск по логину"><div class="group"></div>`);
  const box = el.querySelector('.group');
  const draw = ids => {
    box.innerHTML = ids.filter(i => !have.includes(i)).map(i => person(i, '@' + S.people[i].username)).join('') || '<p class="mut center-text">Некого добавить</p>';
    box.querySelectorAll('[data-id]').forEach(b => b.onclick = async () => {
      const {error} = await db.rpc('add_member', {c: id, who: b.dataset.id});
      if (error) return toast(gErr(error));
      toast('Добавлен'); groupInfo(id);
    });
  };
  draw(contactIds());
  el.querySelector('#au').oninput = async e => {
    const q = e.target.value.trim().replace(/^@/, '').toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (!q) return draw(contactIds());
    const {data} = await db.from('profiles').select('*').ilike('username', q.replace(/_/g, '\\_') + '%').neq('id', me.id).limit(20);
    (data || []).forEach(p => S.people[p.id] = p); draw((data || []).map(p => p.id));
  };
}
