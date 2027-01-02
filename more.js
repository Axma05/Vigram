/* приветствие, заявки, ссылки со сроком, звук групп, эмодзи-статус, форматирование */
const mErr = e => /schema cache|does not exist|Could not find|set_chat_more|join_requests|invite_links|link_create|emoji_status/.test(e.message) && !/Premium/.test(e.message) ? 'Сначала выполните stage23.sql в Supabase' : e.message;
const subPage = (head, html, save) => page(head, html, save);

/* вступление: приветствие, заявки, история */
function entryWindow(id) {
  const c = gById(id), group = c.kind === 'group';
  const el = subPage('Вступление', `<div class="cap">Приветствие новичкам</div><div class="ucardx pad2"><textarea id="wl" rows="3" maxlength="500" placeholder="Например: добро пожаловать! Правила…">${esc(c.welcome || '')}</textarea></div>
    <div class="ucardx">${sw_('ap', 'Заявки на вступление', !!c.approve)}</div><p class="hint">Новые люди вступят только после вашего одобрения.</p>
    ${group ? `<div class="ucardx">${sw_('hh', 'Скрыть старую историю', !!c.hide_history)}</div><p class="hint">Новички увидят только сообщения, написанные после их вступления.</p>` : ''}`, async () => {
    const r = await db.rpc('set_chat_more', {c: id, greet: el.querySelector('#wl').value, need_ok: el.querySelector('#ap').checked, hide: !!el.querySelector('#hh')?.checked});
    if (r.error) return toast(mErr(r.error));
    await groupsLoad(); toast('Сохранено');
  });
}
async function requestsWindow(id) {
  const {data, error} = await db.from('join_requests').select('*').eq('chat_id', id);
  if (error) return toast(mErr(error));
  await people(data.map(x => x.user_id));
  const el = subPage('Заявки', data.map(x => { const p = S.people[x.user_id]; return p ? `<div class="ucardx pad2"><div class="row">${avatar(p)}<b class="grow cut">${esc(p.name)}</b></div><div class="row"><button type="button" class="btn grow" data-ok="${esc(x.user_id)}">Принять</button><button type="button" class="btn soft grow" data-no="${esc(x.user_id)}">Отклонить</button></div></div>` : ''; }).join('') || '<p class="mut center-text">Заявок нет</p>');
  el.querySelectorAll('[data-ok],[data-no]').forEach(b => b.onclick = async () => {
    const r = await db.rpc('answer_join', {c: id, who: b.dataset.ok || b.dataset.no, ok: !!b.dataset.ok});
    if (r.error) return toast(mErr(r.error));
    b.closest('.ucardx').remove();
  });
}
async function linksWindow(id) {
  const {data, error} = await db.from('invite_links').select('*').eq('chat_id', id);
  if (error) return toast(mErr(error));
  const full = code => location.origin + location.pathname + '?join=' + code;
  const note = l => [l.expires_at ? (new Date(l.expires_at) < new Date() ? 'истекла' : `до ${day(l.expires_at)}, ${hm(l.expires_at)}`) : 'бессрочная', l.max_uses ? `${l.uses} из ${l.max_uses}` : `вступили: ${l.uses}`].join(' · ');
  const opts = list_ => list_.map(([v, n]) => `<option value="${v}">${n}</option>`).join('');
  const el = subPage('Управление приглашениями', `<div class="ucardx pad2"><label>Срок действия<select id="lh">${opts([[0, 'Без срока'], [1, '1 час'], [24, '1 день'], [168, '1 неделя']])}</select></label><label>Сколько человек<select id="lm">${opts([[0, 'Без ограничения'], [1, '1'], [10, '10'], [100, '100']])}</select></label><button type="button" class="btn" id="mk">Создать ссылку</button></div>
    ${data.map(l => `<div class="ucardx pad2"><div class="mut">${esc(shortLink(full(l.code)))} · ${note(l)}</div><div class="row"><button type="button" class="btn grow" data-c="${esc(l.code)}">Скопировать</button><button type="button" class="btn soft grow" data-r="${esc(l.code)}">Отозвать</button></div></div>`).join('')}`);
  el.querySelector('#mk').onclick = async () => {
    const r = await db.rpc('link_create', {c: id, hours: +el.querySelector('#lh').value, uses_max: +el.querySelector('#lm').value});
    if (r.error) return toast(mErr(r.error));
    const back = document.querySelector('#modal [data-up]')?.onclick;
    await linksWindow(id);
    const b = document.querySelector('#modal [data-close]'); if (b && back) { b.removeAttribute('data-close'); b.dataset.up = '1'; b.onclick = back; }
  };
  el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => copyText(full(b.dataset.c)));
  el.querySelectorAll('[data-r]').forEach(b => b.onclick = async () => { const r = await db.rpc('link_revoke', {k: b.dataset.r}); if (r.error) return toast(mErr(r.error)); b.closest('.ucardx').remove(); });
}

/* после заявки человек ещё не участник */
const mOpen = openGroup;
openGroup = id => gById(id) ? mOpen(id) : toast('Заявка отправлена. Дождитесь одобрения администратора.');

/* карточки в ленте: «Вы создали группу» и приветствие */
const mFeed = groupFeed;
groupFeed = down => {
  mFeed(down);
  const feed = $('.feed'), c = gById(S.group); if (!feed || !c) return;
  feed.querySelectorAll('.intro').forEach(x => x.remove());
  const group = c.kind === 'group';
  if (!G.posts.length && G.roles[c.id] === 'owner') {
    feed.insertAdjacentHTML('afterbegin', `<div class="intro"><b>Вы создали ${group ? 'группу' : 'канал'}</b><span>${group ? 'Возможности групп:' : 'Возможности каналов:'}</span><ul>${(group ? ['Общая история переписки', 'Публичные ссылки vime://', 'Разный уровень прав', 'Заявки и приветствие'] : ['Неограниченно подписчиков', 'Публичные ссылки vime://', 'Комментарии и реакции', 'Статистика']).map(x => `<li>${x}</li>`).join('')}</ul><button type="button" class="btn">Добавить участников</button></div>`);
    feed.querySelectorAll(':scope > :not(.intro)').forEach(x => x.remove());
    feed.querySelector('.intro .btn').onclick = async () => { const r = await db.from('members').select('*').eq('chat_id', c.id); addWindow(c.id, (r.data || []).map(x => x.user_id)); };
  } else if (c.welcome && G.roles[c.id] === 'member' && !store(`vigram.wel.${me.id}.${c.id}`)) {
    feed.insertAdjacentHTML('afterbegin', `<div class="intro"><b>Добро пожаловать!</b><span class="pre">${esc(c.welcome)}</span><button type="button" class="btn">Понятно</button></div>`);
    feed.querySelector('.intro .btn').onclick = e => { store(`vigram.wel.${me.id}.${c.id}`, '1'); e.target.closest('.intro').remove(); };
    feed.scrollTop = 0;
  }
};

/* звук и уведомления групп и каналов */
const gMuted = id => chatSet('gmute').has(String(id));
const gWatch = setInterval(() => {
  if (!me || !G.ready || !db.channel) return;
  clearInterval(gWatch);
  db.channel('group-notify').on('postgres_changes', {event: 'INSERT', schema: 'public', table: 'posts'}, ({new: p}) => {
    const c = gById(p.chat_id);
    if (!c || p.sender === me.id || gMuted(c.id) || (!document.hidden && S.group === c.id)) return;
    if (flag('sound')) beep();
    if (flag('notify') && window.Notification?.permission === 'granted') navigator.serviceWorker?.ready.then(r => r.showNotification(c.title, {body: String(p.body).slice(0, 120), icon: 'icon-192.png', tag: 'g' + c.id}));
  }).subscribe();
}, 1000);
const mInfo = groupInfo;
groupInfo = async id => {
  await mInfo(id);
  const tiles = document.querySelector('#modal .utiles'); if (!tiles || !gById(id)) return;
  const b = document.createElement('button'); b.type = 'button';
  const paint = () => { b.innerHTML = `${vi(V[gMuted(id) ? 'mute' : 'bell'])}<span>Звук</span>`; };
  b.onclick = () => { toggleSet('gmute', String(id)); paint(); toast(gMuted(id) ? 'Уведомления выключены' : 'Уведомления включены'); };
  paint(); tiles.firstElementChild.after(b);
};

/* эмодзи-статус */
const mPremium = premiumWindow;
premiumWindow = async () => {
  await mPremium();
  const p = S.people[me.id], box = document.querySelector('#modal .pad'); if (!box || !(premium(p) || p.staff)) return;
  box.insertAdjacentHTML('beforeend', `<div class="cap">Эмодзи-статус рядом с именем</div><div class="estats" data-e>${['', '🔥', '⭐', '💜', '😎', '🎮', '🎄', '🚀', '👑', '🌙', '⚡', '🐱'].map(x => `<button type="button" data-e="${x}" class="${(p.emoji_status || '') === x ? 'on' : ''}">${x || 'Нет'}</button>`).join('')}</div>`);
  box.querySelectorAll('.estats button').forEach(b => b.onclick = async () => {
    const v = b.dataset.e || null;
    const r = await db.from('profiles').update({emoji_status: v}).eq('id', me.id);
    if (r.error) return toast(mErr(r.error));
    p.emoji_status = v; box.querySelectorAll('.estats button').forEach(x => x.classList.toggle('on', x === b)); view(); toast('Сохранено');
  });
};

/* форматирование: **жирный** __курсив__ ~~зачёркнутый~~ `код` ||спойлер|| */
const FMT = /(\*\*[^*\n]+\*\*|(?<![\w])__[^\n]+?__(?![\w])|~~[^~\n]+~~|`[^`\n]+`|\|\|[^|\n]+\|\|)/;
const FTAG = {'**': ['b', ''], '__': ['i', ''], '~~': ['s', ''], '`': ['code', ''], '||': ['span', 'spoiler']};
function formatText(root) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), found = [];
  for (let n; (n = walk.nextNode());) {
    const h = n.parentElement;
    if (FMT.test(n.data) && h.closest('.msg,.line') && !h.closest('code,.meta,a,.vime,textarea')) found.push(n);
  }
  for (const n of found) {
    n.replaceWith(...n.data.split(FMT).map((t, i) => {
      if (!(i % 2)) return document.createTextNode(t);
      const key = t[0] === '`' ? '`' : t.slice(0, 2), [tag, cls] = FTAG[key], x = document.createElement(tag);
      x.className = cls; x.textContent = t.slice(key.length, -key.length);
      return x;
    }));
  }
}
new MutationObserver(list_ => { for (const m of list_) for (const n of m.addedNodes) formatText(n.nodeType === 1 ? n : m.target); })
  .observe(document.body, {childList: true, subtree: true});
document.addEventListener('click', e => {
  const s = e.target.closest?.('.spoiler:not(.shown)'); if (!s) return;
  e.stopPropagation(); e.preventDefault(); s.classList.add('shown');
}, true);

/* новые темы */
const mLook = lookWindow;
lookWindow = () => {
  mLook();
  const grid = document.querySelector('#modal .grid3'); if (!grid) return;
  for (const [k, n, a, b] of [['axma', 'AXMA Dark', '#0d0b14', '#6d3fd1'], ['lavender', 'Лаванда', '#eee9fb', '#d9ccff'], ['cyber', 'Cyber', '#07111c', '#0a6c74'], ['obsidian', 'Obsidian', '#000', '#33333a']]) {
    const x = document.createElement('button'); x.className = 'theme'; x.dataset.skin = k; x.style.background = a; x.innerHTML = `<i style="background:${b}"></i>${n}`;
    x.onclick = () => { document.documentElement.dataset.skin = k; store('vigram.look', k); store('vigram.auto', '0'); const auto = document.querySelector('#modal #auto'); if (auto) auto.checked = false; paintBar(); };
    grid.append(x);
  }
};
