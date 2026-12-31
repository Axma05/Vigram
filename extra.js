/* реакции/опросы/комментарии, кружочки, свои стикеры, приватность, защита, анимированный аватар, игры */
const X = {r: [], v: [], c: [], unread: {}, hidden: null, ch: null};
const xErr = e => /schema cache|does not exist|post_|poll|comments|privacy|anim|media_type|read_chat|unread|pin_post|mime/.test(e.message) ? 'Сначала выполните stage17.sql в Supabase' : e.message;
const target = () => S.peer || 'g' + S.group;
const tap = (el, fn) => el.onclick = e => { e.stopPropagation(); fn(e); };
const signUrl = async path => (await db.storage.from('media').createSignedUrls([path], 3600)).data?.[0]?.signedUrl;

/* ---------- кружочки и стикеры ---------- */
const xContent = content;
content = m => {
  const u = esc(links[m.media]?.url || '');
  if (m.media_type === 'circle') return `<video class="circle" playsinline preload="metadata" src="${u}#t=0.1"></video>`;
  if (m.media_type === 'sticker') return `<img class="mysticker" src="${u}" alt="Стикер">`;
  return xContent(m);
};
document.addEventListener('click', e => {
  const v = e.target.closest?.('video.circle'); if (!v) return;
  e.stopPropagation(); v.paused ? v.play().catch(() => {}) : v.pause();
}, true);

async function recordCircle() {
  const to = target(); let stream;
  if (!window.MediaRecorder) return toast('Запись не поддерживается');
  try { stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'user', width: 480, height: 480}, audio: true}); }
  catch (e) { return toast('Нет доступа к камере или микрофону'); }
  const el = document.createElement('div'); el.className = 'overlay';
  el.innerHTML = '<video autoplay muted playsinline></video><b>0:00</b><div class="row"><button class="btn soft">Отмена</button><button class="btn">Отправить</button></div>';
  document.body.append(el); el.querySelector('video').srcObject = stream;
  const mr = new MediaRecorder(stream, {videoBitsPerSecond: 900000}), chunks = [], t0 = Date.now();
  let send = false;
  const end = ok => { send = ok; clearInterval(timer); if (mr.state !== 'inactive') mr.stop(); };
  const timer = setInterval(() => { const n = Math.round((Date.now() - t0) / 1000); el.querySelector('b').textContent = clock(n); if (n >= 60) end(true); }, 500);
  mr.ondataavailable = e => chunks.push(e.data);
  mr.onstop = () => {
    stream.getTracks().forEach(t => t.stop()); el.remove();
    if (!send) return;
    const type = mr.mimeType.split(';')[0] || 'video/webm';
    sendMedia(to, new Blob(chunks, {type}), 'circle', type.split('/')[1], Math.max(1, Math.round((Date.now() - t0) / 1000)));
  };
  mr.start();
  const [no, yes] = el.querySelectorAll('button'); no.onclick = () => end(false); yes.onclick = () => end(true);
}
function composeButtons() {
  const pill = $('.compose .pill'); if (!pill || pill.querySelector('.cam')) return;
  const add = (cls, icon, label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ci ' + cls; b.textContent = icon; b.setAttribute('aria-label', label); b.onclick = fn; pill.querySelector('.clip').before(b); };
  if (S.group) add('pollbtn', '📊', 'Опрос', pollWindow);
  add('cam', '⭕', 'Видеосообщение', recordCircle);
}
const xPicker = stickerPicker;
stickerPicker = picker => {
  xPicker(picker);
  picker.querySelector('.stickers').insertAdjacentHTML('afterend', '<div class="mine-st"></div>');
  const box = picker.querySelector('.mine-st'), dir = me.id + '/stickers';
  const draw = async () => {
    const {data} = await db.storage.from('media').list(dir, {limit: 40}) || {};
    const paths = (data || []).map(f => dir + '/' + f.name);
    const urls = paths.length ? (await db.storage.from('media').createSignedUrls(paths, 3600)).data || [] : [];
    box.innerHTML = `<label class="addst">+<input type="file" accept="image/*" hidden></label>` + urls.map(u => `<button type="button" data-p="${esc(u.path)}"><img src="${esc(u.signedUrl)}" alt="Мой стикер"></button>`).join('');
    box.querySelector('input').onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, 256 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(async b => { const r = await db.storage.from('media').upload(`${dir}/${Date.now()}.png`, b, {contentType: 'image/png'}); r.error ? toast(xErr(r.error)) : draw(); }, 'image/png');
      };
      img.src = URL.createObjectURL(f);
    };
    box.querySelectorAll('[data-p]').forEach(b => {
      tap(b, async () => { const blob = await (await fetch(b.querySelector('img').src)).blob(); picker.hidden = true; sendMedia(target(), blob, 'sticker', 'png'); });
      b.oncontextmenu = e => { e.preventDefault(); const m = modal('Стикер', '<button class="btn">Удалить стикер</button>', false); m.querySelector('.btn').onclick = async () => { closeModal(); await db.storage.from('media').remove([b.dataset.p]); draw(); }; };
    });
  };
  draw().catch(() => {});
};
const xChat = chat;
chat = () => { xChat(); if (S.peer && !S.group && !S.bot) composeButtons(); };

/* ---------- группы и каналы ---------- */
const xFeed = groupFeed;
groupFeed = down => {
  xFeed(down);
  const feedEl = $('.feed'), c = gById(S.group); if (!feedEl || !c) return;
  feedEl.querySelectorAll('.msg').forEach(el => {
    const m = G.posts.find(x => x.id === +el.dataset.id); if (!m) return;
    const meta = el.querySelector('.meta'), add = h => meta.insertAdjacentHTML('beforebegin', h);
    if (m.poll) {
      const votes = X.v.filter(v => v.post_id === m.id), mine = votes.find(v => v.user_id === me.id)?.opt;
      add(`<span class="poll">${m.poll.map((o, i) => { const p = votes.length ? Math.round(votes.filter(v => v.opt === i).length * 100 / votes.length) : 0;
        return `<span role="button" data-o="${i}" class="${mine === i ? 'mine' : ''}" style="--p:${mine === undefined ? 0 : p}%"><span>${esc(o)}</span><b>${mine === undefined ? '' : p + '%'}</b></span>`; }).join('')}<small class="mut">Голосов: ${votes.length}</small></span>`);
    }
    const rs = X.r.filter(r => r.post_id === m.id), my = rs.find(r => r.user_id === me.id)?.emoji;
    if (rs.length) add(`<span class="reacts">${EMOJI.map(e => [e, rs.filter(r => r.emoji === e).length]).filter(x => x[1]).map(([e, n]) => `<span class="react ${my === e ? 'mine' : ''}" data-e="${e}">${e} ${n}</span>`).join('')}</span>`);
    if (c.kind === 'channel') add(`<span role="button" class="comments">💬 Комментарии${X.c.filter(x => x.post_id === m.id).length ? ' · ' + X.c.filter(x => x.post_id === m.id).length : ''}</span>`);
    el.querySelectorAll('[data-o]').forEach(b => tap(b, () => vote(m.id, +b.dataset.o)));
    el.querySelectorAll('[data-e]').forEach(b => tap(b, () => postReact(m.id, b.dataset.e)));
    const cm = el.querySelector('.comments'); if (cm) tap(cm, () => commentsWindow(m));
  });
  $('.chat .gpin')?.remove();
  const pin = c.pinned && G.posts.find(x => x.id === c.pinned);
  if (pin) {
    feedEl.insertAdjacentHTML('beforebegin', `<button type="button" class="gpin"><b>Закреплённое</b><span class="cut">${esc(preview(pin.body))}</span></button>`);
    $('.chat .gpin').onclick = () => feedEl.querySelector(`[data-id="${pin.id}"]`)?.scrollIntoView({block: 'center'});
  }
};
async function extraLoad() {
  const id = S.group, ids = G.posts.map(p => p.id); if (!id || !ids.length) return;
  const [r, v, c] = await Promise.all(['post_reactions', 'poll_votes', 'comments'].map(t => db.from(t).select('*').in('post_id', ids)));
  if (S.group !== id) return;
  X.r = r.data || []; X.v = v.data || []; X.c = c.data || [];
  groupFeed();
}
const xPosts = postsLoad;
postsLoad = async down => {
  const id = S.group;
  await xPosts(down);
  if (!id || S.group !== id) return;
  const last = G.posts[G.posts.length - 1];
  if (last && !document.hidden) { delete X.unread[id]; await db.rpc('read_chat', {c: id, upto: last.id}); list(); }
  extraLoad();
};
async function postReact(id, emoji) {
  const mine = X.r.find(r => r.post_id === id && r.user_id === me.id), q = db.from('post_reactions');
  const res = mine?.emoji === emoji ? await q.delete().eq('post_id', id).eq('user_id', me.id)
    : mine ? await q.update({emoji}).eq('post_id', id).eq('user_id', me.id) : await q.insert({post_id: id, emoji});
  if (res.error) return toast(xErr(res.error));
  extraLoad();
}
async function vote(id, opt) {
  const mine = X.v.find(v => v.post_id === id && v.user_id === me.id), q = db.from('poll_votes');
  const res = mine ? await q.update({opt}).eq('post_id', id).eq('user_id', me.id) : await q.insert({post_id: id, opt});
  if (res.error) return toast(xErr(res.error));
  extraLoad();
}
async function commentsWindow(post) {
  const rows = X.c.filter(x => x.post_id === post.id).sort((a, b) => a.id - b.id);
  await people([...new Set(rows.map(x => x.sender))]);
  const el = modal('Комментарии', `<div class="group pad"><div class="line">${esc(post.body)}</div></div>
    ${rows.map(x => `<div class="group pad"><div class="row"><b class="grow">${esc(S.people[x.sender]?.name || 'Участник')}</b><span class="mut">${hm(x.created_at)}</span>${x.sender === me.id || gBoss(post.chat_id) ? `<button class="ib" data-d="${x.id}" aria-label="Удалить">✕</button>` : ''}</div><div>${esc(x.body)}</div></div>`).join('') || '<p class="mut center-text">Будьте первым</p>'}
    <form class="row"><input class="grow" maxlength="1000" placeholder="Комментарий"><button class="btn">➤</button></form>`);
  const redo = async () => { await extraLoad(); commentsWindow(post); };
  el.querySelector('form').onsubmit = async e => {
    e.preventDefault(); const body = el.querySelector('input').value.trim(); if (!body) return;
    const r = await db.from('comments').insert({post_id: post.id, body}); r.error ? toast(xErr(r.error)) : redo();
  };
  el.querySelectorAll('[data-d]').forEach(b => b.onclick = async () => { await db.from('comments').delete().eq('id', +b.dataset.d); redo(); });
}
function pollWindow() {
  const id = S.group, el = modal('Новый опрос', `<input id="pq" maxlength="200" placeholder="Вопрос">${[1, 2, 3, 4, 5].map(i => `<input class="po" maxlength="80" placeholder="Вариант ${i}">`).join('')}<button class="btn">Создать</button>`);
  el.querySelector('.btn').onclick = async () => {
    const body = el.querySelector('#pq').value.trim(), poll = [...el.querySelectorAll('.po')].map(x => x.value.trim()).filter(Boolean);
    if (!body || poll.length < 2) return toast('Нужен вопрос и хотя бы два варианта');
    const {error} = await db.from('posts').insert({chat_id: id, body: '📊 ' + body, poll});
    if (error) return toast(xErr(error));
    closeModal(); postsLoad(true);
  };
}
const xMenu = postMenu;
postMenu = m => {
  if (!m) return;
  xMenu(m);
  const box = document.querySelector('#modal .group'); if (!box) return;
  box.insertAdjacentHTML('afterbegin', `<div class="emojis">${EMOJI.map(e => `<button type="button" data-e="${e}">${e}</button>`).join('')}</div>`);
  const pinned = gById(m.chat_id)?.pinned === m.id;
  box.insertAdjacentHTML('beforeend', (m.poll ? '' : '<button class="set" data-x="fwd">Переслать</button>') + (gBoss(m.chat_id) ? `<button class="set" data-x="pin">${pinned ? 'Открепить' : 'Закрепить'}</button>` : ''));
  box.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { closeModal(); postReact(m.id, b.dataset.e); });
  box.querySelectorAll('[data-x]').forEach(b => b.onclick = async () => {
    if (b.dataset.x === 'fwd') return postForward(m);
    closeModal();
    const p = pinned ? null : m.id, {error} = await db.rpc('pin_post', {c: m.chat_id, p});
    if (error) return toast(xErr(error));
    gById(m.chat_id).pinned = p; groupFeed();
  });
};
function postForward(m) {
  const people_ = [me.id, ...contactIds()], chats = G.chats.filter(c => c.kind === 'group' || gBoss(c.id));
  const el = modal('Переслать', `<div class="group">${people_.map(i => person(i, i === me.id ? 'Избранное' : '@' + S.people[i].username)).join('')}${chats.map(c => `<button class="item" data-id="g${c.id}">${gAv(c)}<span class="grow"><b>${esc(c.title)}</b></span></button>`).join('')}</div>`);
  el.querySelectorAll('[data-id]').forEach(b => b.onclick = async () => {
    const to = b.dataset.id; closeModal(); toast('Пересылаем…');
    if (m.media) {
      const blob = await (await fetch(links[m.media].url)).blob();
      await sendMedia(to, blob, m.media_type, m.media.split('.').pop(), m.duration, m.body);
    } else {
      const r = to.startsWith('g') ? await db.from('posts').insert({chat_id: +to.slice(1), body: m.body}) : await db.from('messages').insert({recipient: to, body: m.body});
      if (r.error) return toast(r.error.message);
      await load();
    }
    toast('Переслано');
  });
}
const xGroupChat = groupChat;
groupChat = () => { xGroupChat(); composeButtons(); };
const xGroupList = groupList;
groupList = el => {
  xGroupList(el);
  el?.querySelectorAll('[data-g]').forEach(b => {
    const n = X.unread[b.dataset.g];
    if (n && !b.querySelector('.unread')) b.insertAdjacentHTML('beforeend', `<span class="unread">${n}</span>`);
  });
};
const xGroups = groupsLoad;
groupsLoad = async () => {
  await xGroups();
  const {data} = await db.rpc('unread');
  X.unread = Object.fromEntries((Array.isArray(data) ? data : []).filter(r => r.chat_id !== S.group).map(r => [r.chat_id, r.n]));
  list();
};
function extraChannel() {
  if (X.ch) db.removeChannel(X.ch);
  X.ch = db.channel('extra-' + me.id);
  ['post_reactions', 'poll_votes', 'comments'].forEach(t => X.ch.on('postgres_changes', {event: '*', schema: 'public', table: t}, () => extraLoad()));
  X.ch.on('postgres_changes', {event: '*', schema: 'public', table: 'chats'}, async () => { await groupsLoad(); if (S.group) groupFeed(); });
  X.ch.subscribe();
}

/* ---------- приватность ---------- */
const xPeople = people;
people = async ids => {
  await xPeople(ids);
  if (X.hidden && S.people[me.id]) ['avatar', 'birthday'].forEach(k => { if (X.hidden[k]) S.people[me.id][k] = X.hidden[k]; });
};
async function hiddenLoad() {
  const {data} = await db.from('hidden_fields').select('*').eq('user_id', me.id);
  X.hidden = data?.[0] || null;
  if (X.hidden && S.people[me.id]) { await people([]); view(); }
}
const xPrivacy = privacyWindow;
privacyWindow = async () => {
  xPrivacy();
  const box = document.querySelector('#modal .pad'), {data, error} = await db.from('privacy').select('*').eq('user_id', me.id);
  const cur = data?.[0] || {}, two = [['all', 'Все'], ['nobody', 'Никто']], three = [['all', 'Все'], ['contacts', 'Контакты'], ['nobody', 'Никто']];
  box.insertAdjacentHTML('afterbegin', `<div class="cap">Кто видит и может</div><div class="group">${[['photo', 'Фото профиля', two], ['birthday', 'День рождения', two], ['gifts', 'Мои подарки', three], ['msg', 'Писать мне', three], ['invite', 'Добавлять в группы', three]]
    .map(([k, n, o]) => `<label class="set"><span class="grow">${n}</span><select data-pv="${k}">${o.map(([v, t]) => `<option value="${v}" ${(cur[k] || 'all') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`).join('')}</div>
    <div class="mut">«Контакты» — те, кому вы сами писали.${error ? ' Нужен stage17.sql.' : ''}</div>`);
  box.querySelectorAll('[data-pv]').forEach(s => s.onchange = async () => {
    const r = await db.rpc('set_privacy', {field: s.dataset.pv, val: s.value});
    if (r.error) return toast(xErr(r.error));
    delete S.people[me.id]; await xPeople([me.id]); await hiddenLoad(); view(); toast('Сохранено');
  });
};

/* ---------- код-пароль ---------- */
async function passHash(code, salt) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveBits']);
  return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.deriveBits({name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 100000, hash: 'SHA-256'}, k, 256))));
}
const passGet = () => { try { return JSON.parse(store('vigram.pass') || 'null'); } catch (e) { return null; } };
function gate(cls, title, submit, out) {
  if (document.querySelector('.' + cls)) return;
  const el = document.createElement('form'); el.className = 'overlay ' + cls;
  el.innerHTML = `<h2>${title}</h2><input type="password" inputmode="numeric" autocomplete="off" maxlength="8"><button class="btn">Войти</button><button type="button" class="link">${out}</button>`;
  document.body.append(el);
  el.onsubmit = async e => { e.preventDefault(); const i = el.querySelector('input'); if (!await submit(i.value)) { i.value = ''; toast('Неверный код'); } };
  el.querySelector('.link').onclick = async () => { store('vigram.pass', ''); await db.auth.signOut(); location.reload(); };
}
function lock() {
  const p = passGet(); if (!p || !me) return;
  gate('locked', 'Введите код-пароль', async v => { if (await passHash(v, p.salt) !== p.hash) return false; document.querySelector('.locked').remove(); return true; }, 'Забыли код? Выйти из аккаунта');
}
let away = 0;
document.addEventListener('visibilitychange', () => { if (document.hidden) away = Date.now(); else if (away && Date.now() - away > 60000) lock(); });
function passWindow() {
  const on = !!passGet();
  const el = modal('Код-пароль', `<p class="mut">Спрашивается при открытии приложения на этом телефоне.</p><input id="pc" type="password" inputmode="numeric" maxlength="8" placeholder="Новый код, 4–8 цифр"><button class="btn">${on ? 'Изменить код' : 'Включить'}</button>${on ? '<button class="link red">Выключить</button>' : ''}`);
  el.querySelector('.btn').onclick = async () => {
    const v = el.querySelector('#pc').value;
    if (!/^\d{4,8}$/.test(v)) return toast('Нужно 4–8 цифр');
    const salt = String(crypto.getRandomValues(new Uint32Array(2)));
    store('vigram.pass', JSON.stringify({salt, hash: await passHash(v, salt)})); closeModal(); toast('Код-пароль включён');
  };
  const off = el.querySelector('.link'); if (off) off.onclick = () => { store('vigram.pass', ''); closeModal(); toast('Код-пароль выключен'); };
}

/* ---------- двухэтапный вход ---------- */
async function twoStepWindow() {
  const list_ = await db.auth.mfa?.listFactors();
  if (!list_ || list_.error) return toast('Двухэтапный вход недоступен');
  const on = list_.data.totp[0];
  if (on) {
    const el = modal('Двухэтапный вход', '<p>Включён. При входе нужен код из приложения-аутентификатора.</p><button class="btn">Выключить</button>');
    el.querySelector('.btn').onclick = async () => { const r = await db.auth.mfa.unenroll({factorId: on.id}); if (r.error) return toast(r.error.message); closeModal(); toast('Выключен'); };
    return;
  }
  const intro = modal('Двухэтапный вход', '<p class="mut">Понадобится Google Authenticator. Если потеряете его, войти не получится: отключить защиту сможет только владелец сервера в Supabase.</p><button class="btn">Включить</button>');
  intro.querySelector('.btn').onclick = async () => {
    for (const f of list_.data.all || []) if (f.status !== 'verified') await db.auth.mfa.unenroll({factorId: f.id});
    const r = await db.auth.mfa.enroll({factorType: 'totp'});
    if (r.error) return toast(r.error.message);
    const el = modal('Двухэтапный вход', `<p>1. Скопируйте ключ и добавьте его в Google Authenticator («+» → «Ввести ключ»).</p><button class="btn soft" data-copy>${esc(r.data.totp.secret)}</button><p>2. Введите 6 цифр оттуда.</p><input id="otp" inputmode="numeric" maxlength="6"><button class="btn" data-ok>Подтвердить</button>`);
    el.querySelector('[data-copy]').onclick = () => navigator.clipboard?.writeText(r.data.totp.secret).then(() => toast('Ключ скопирован')).catch(() => {});
    el.querySelector('[data-ok]').onclick = async () => {
      const v = await db.auth.mfa.challengeAndVerify({factorId: r.data.id, code: el.querySelector('#otp').value.trim()});
      if (v.error) return toast('Неверный код');
      closeModal(); toast('Двухэтапный вход включён');
    };
  };
}
async function twoStepCheck() {
  const a = await db.auth.mfa?.getAuthenticatorAssuranceLevel();
  if (!a?.data || a.data.nextLevel !== 'aal2' || a.data.currentLevel === 'aal2') return;
  const f = (await db.auth.mfa.listFactors()).data.totp[0];
  gate('twostep', 'Код из Google Authenticator', async code => { const v = await db.auth.mfa.challengeAndVerify({factorId: f.id, code}); if (v.error) return false; location.reload(); return true; }, 'Выйти из аккаунта');
}

/* ---------- анимированный аватар и оформление Premium ---------- */
const ACCENTS = ['#9b72e8', '#e5679b', '#2f9bf0', '#2fbf8f', '#f0952a'];
const paintAccent = () => { const c = me && premium(S.people[me.id] || {}) && store('vigram.accent'); c ? document.documentElement.style.setProperty('--acc', c) : document.documentElement.style.removeProperty('--acc'); };
async function animInto(p, host) {
  if (!p?.anim || !premium(p) || !host) return;
  const url = await signUrl(p.anim);
  if (url && host.isConnected) host.insertAdjacentHTML('afterbegin', `<video class="anim" autoplay loop muted playsinline src="${esc(url)}"></video>`);
}
const xProfile = profile;
profile = async id => { await xProfile(id); if (id !== me.id) animInto(S.people[id], document.querySelector('#modal .ucard')); };
const xPremium = premiumWindow;
premiumWindow = async () => {
  await xPremium();
  const p = S.people[me.id], box = document.querySelector('#modal .pad'); if (!box) return;
  if (!premium(p)) return box.insertAdjacentHTML('beforeend', '<p class="mut center-text">Ещё в Premium: анимированный аватар, свой цвет приложения и подарок «Корона».</p>');
  box.insertAdjacentHTML('beforeend', `<div class="cap">Цвет приложения</div><div class="swatches">${ACCENTS.map(c => `<button type="button" data-c="${c}" style="background:${c}" aria-label="Цвет"></button>`).join('')}</div>
    <label class="btn soft">Анимированный аватар (видео до 5 МБ)<input type="file" accept="video/mp4,video/webm" hidden></label>${p.anim ? '<button class="link red" data-noanim>Убрать анимацию</button>' : ''}`);
  box.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { store('vigram.accent', b.dataset.c); paintAccent(); });
  const save = async anim => { const r = await db.from('profiles').update({anim}).eq('id', me.id); if (r.error) return toast(xErr(r.error)); p.anim = anim; view(); toast('Сохранено'); };
  box.querySelector('input[type=file]').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    if (f.size > 5 * 1024 * 1024) return toast('Видео больше 5 МБ');
    const path = `${me.id}/anim/${Date.now()}.${f.type === 'video/webm' ? 'webm' : 'mp4'}`;
    toast('Загрузка…');
    const r = await db.storage.from('media').upload(path, f, {contentType: f.type});
    r.error ? toast(xErr(r.error)) : save(path);
  };
  const no = box.querySelector('[data-noanim]'); if (no) no.onclick = () => save(null);
};

/* ---------- эффект открытия и тираж ---------- */
const xGift = giftView;
giftView = async (id, msgId) => {
  await xGift(id, msgId);
  const g = gifts[id];
  if (g && g.owner === me.id && g.sender !== me.id && !chatSet('opened').has(String(id))) {
    toggleSet('opened', String(id));
    document.querySelector('#modal .stage')?.classList.add('opening');
    salute();
  }
};
const xShop = shop;
shop = async peer => {
  await xShop(peer);
  const {data} = await db.from('gift_types').select('*');
  (data || []).forEach(t => {
    const b = document.querySelector(`#modal [data-k="${t.type}"]`); if (!b) return;
    const left = t.supply - t.sold;
    if (t.supply <= 10000) b.insertAdjacentHTML('beforeend', `<small class="mut">${left > 0 ? 'осталось ' + left : 'раскуплено'}</small>`);
    if (t.type === 'crown') b.insertAdjacentHTML('afterbegin', '<em>Premium</em>');
  });
};

/* ---------- игры ---------- */
function gamesWindow() {
  const el = modal('Игры', `<div class="group">${sqRow('ttt', '#8b63d9', 'bolt', 'Крестики-нолики')}${sqRow('mem', '#2f8fe0', 'star', 'Найди пару')}</div>`);
  el.querySelector('[data-k=ttt]').onclick = tictactoe;
  el.querySelector('[data-k=mem]').onclick = memory;
}
function tictactoe() {
  const b = Array(9).fill(''), L = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const el = modal('Крестики-нолики', `<p class="center-text">Вы играете ✕</p><div class="board">${b.map((_, i) => `<button data-i="${i}"></button>`).join('')}</div><button class="btn">Заново</button>`);
  const say = t => el.querySelector('p').textContent = t, win = s => L.some(l => l.every(i => b[i] === s));
  const spot = s => L.map(l => l.filter(i => !b[i]).length === 1 && l.filter(i => b[i] === s).length === 2 ? l.find(i => !b[i]) : null).find(i => i !== null);
  let over = false;
  const put = (i, s) => { b[i] = s; el.querySelector(`[data-i="${i}"]`).textContent = s; if (win(s)) { over = true; say(s === '✕' ? 'Вы выиграли!' : 'Победил телефон'); } else if (b.every(Boolean)) { over = true; say('Ничья'); } };
  el.querySelectorAll('[data-i]').forEach(x => x.onclick = () => {
    const i = +x.dataset.i; if (over || b[i]) return;
    put(i, '✕'); if (over) return;
    const free = b.map((v, j) => v ? null : j).filter(j => j !== null);
    put(spot('○') ?? spot('✕') ?? (b[4] ? free[Math.random() * free.length | 0] : 4), '○');
  });
  el.querySelector('.btn').onclick = tictactoe;
}
function memory() {
  const set = ['🎁', '🚀', '🌹', '💎', '🐻', '🎂', '⭐', '🐸'], cards = [...set, ...set].sort(() => Math.random() - .5);
  const el = modal('Найди пару', `<p class="center-text">Ходов: 0</p><div class="board four">${cards.map((_, i) => `<button data-i="${i}"></button>`).join('')}</div><button class="btn">Заново</button>`);
  let open = [], moves = 0, found = 0;
  el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
    if (b.textContent || open.length === 2) return;
    b.textContent = cards[+b.dataset.i]; open.push(b);
    if (open.length < 2) return;
    el.querySelector('p').textContent = 'Ходов: ' + ++moves;
    if (open[0].textContent === open[1].textContent) { open = []; if (++found === 8) el.querySelector('p').textContent = `Победа за ${moves} ходов!`; }
    else setTimeout(() => { open.forEach(x => x.textContent = ''); open = []; }, 700);
  });
  el.querySelector('.btn').onclick = memory;
}

/* ---------- настройки и запуск ---------- */
const xView = view;
view = () => {
  xView(); paintAccent();
  if (S.tab === 'profile') animInto(S.people[me.id], document.querySelector('.view .hero'));
  const out = S.tab === 'settings' && document.querySelector('.view [data-act=out]');
  if (!out) return;
  out.closest('.group').insertAdjacentHTML('beforebegin', `<div class="group">${[['pass', '#3fb950', 'lock', 'Код-пароль'], ['two', '#e5484d', 'lock', 'Двухэтапный вход'], ['games', '#f0a020', 'bolt', 'Игры']].map(([k, c, i, n]) => sqRow(k, c, i, n)).join('')}</div>`);
  const fn = {pass: passWindow, two: twoStepWindow, games: gamesWindow};
  document.querySelectorAll('.view [data-k]').forEach(b => { if (fn[b.dataset.k]) b.onclick = fn[b.dataset.k]; });
};
let booted = null;
const boot = setInterval(() => {
  if (!me) { booted = null; return; }
  if (booted === me.id || !document.querySelector('.view')) return;
  booted = me.id; lock(); twoStepCheck(); hiddenLoad(); extraChannel(); groupsLoad(); view();
}, 400);
