/* Новое сообщение, карточка пользователя, Premium, маркет подарков, помощь */
const uiErr = e => /list_gift|buy_gift|buy_premium|price|schema cache/.test(e.message) ? 'Сначала выполните stage16.sql в Supabase' : e.message;
const seenText = t => {
  if (!t) return 'был(а) недавно';
  const d = new Date(t);
  return Date.now() - d < 150000 ? 'в сети' : d.toDateString() === new Date().toDateString() ? `был(а) сегодня в ${hm(t)}` : `был(а) ${day(t)}`;
};
const sqRow = (k, color, icon, name, tag) => `<button type="button" class="set" data-k="${k}"><span class="sq" style="background:${color}">${I[icon]}</span><span class="grow">${name}${tag ? ` <em class="tag">${tag}</em>` : ''}</span></button>`;

function newMessage() {
  const ids = contactIds();
  let letter = '';
  const el = modal('Новое сообщение', `<div class="group">${sqRow('group', '#2f8fe0', 'contacts', 'Создать группу')}${sqRow('channel', '#3fb950', 'bell', 'Создать канал')}</div>
    <div class="group"><div class="cap">По алфавиту</div>${ids.map(i => { const p = S.people[i], l = p.name[0].toUpperCase(), show = l !== letter ? l : ''; letter = l;
      return `<button class="item" data-id="${esc(i)}"><span class="letter">${esc(show)}</span>${avatar(p)}<span class="grow"><div class="cut"><b>${esc(p.name)}</b>${badge(p)}</div><div class="mut cut" data-seen="${esc(i)}">был(а) недавно</div></span></button>`; }).join('') || '<p class="mut center-text">Пока нет контактов</p>'}</div>
    <button type="button" class="fab add" aria-label="Добавить контакт">${I.user}<b>+</b></button>`);
  el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { closeModal(); newChatWindow(); if (b.dataset.k === 'channel') document.querySelector('#modal [data-k=channel]')?.click(); });
  el.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { closeModal(); openChat(b.dataset.id); });
  el.querySelector('.add').onclick = () => { closeModal(); S.tab = 'contacts'; view(); $('#search')?.focus(); };
  ids.slice(0, 40).forEach(async i => { const {data} = await db.rpc('seen', {who: i}); const x = el.querySelector(`[data-seen="${i}"]`); if (x) x.textContent = seenText(data); });
}

/* карточка пользователя (заменяет прежнее окно профиля) */
async function profile(id) {
  if (id === me.id) { closeModal(); S.tab = 'profile'; S.peer = null; chat(); return view(); }
  delete S.people[id]; await people([id]);
  const p = S.people[id]; if (!p) return;
  const muted = () => chatSet('mute').has(id);
  const tile = (k, ico, label) => `<button type="button" data-u="${k}"><i>${ico}</i><span>${label}</span></button>`;
  const el = modal('', `<div class="ucard c${hue(p.id)}">${photo(p) || `<span class="big">${esc(p.name[0].toUpperCase())}</span>`}
      <div class="uinfo"><h2>${esc(p.name)}${badge(p)}</h2><div class="ust">${p.status ? esc(p.status) : 'был(а) недавно'}</div>
      <div class="tiles">${tile('chat', '💬', 'Чат')}${tile('mute', muted() ? '🔕' : '🔔', 'Звук')}${tile('call', '📞', 'Звонок')}${tile('video', '📹', 'Видео')}</div>
      ${p.music ? `<div class="music"><div class="cut">🎵 ${esc(p.music_name || 'Музыка')}</div><audio controls preload="none" data-music="${esc(p.music)}"></audio></div>` : ''}</div></div>
    <div class="group pad">${about(p)}</div>
    <button class="btn" data-shop>🎁 Отправить подарок</button><button class="link red" data-block hidden></button><div class="chips"><span>Подарки</span></div><div id="theirs"></div>`);
  el.classList.add('card-page');
  loadMusic();
  db.rpc('seen', {who: id}).then(({data}) => { const x = el.querySelector('.ust'); if (data && !p.status) x.textContent = seenText(data); });
  el.querySelectorAll('[data-u]').forEach(b => b.onclick = () => {
    const k = b.dataset.u;
    if (k === 'mute') { toggleSet('mute', id); b.querySelector('i').textContent = muted() ? '🔕' : '🔔'; return toast(muted() ? 'Уведомления выключены' : 'Уведомления включены'); }
    closeModal(); openChat(id);
    if (k === 'call' || k === 'video') startCall(id, k === 'video');
  });
  blockButton(id, el.querySelector('[data-block]'));
  el.querySelector('[data-shop]').onclick = () => shop(id);
  showGifts(id, el.querySelector('#theirs'));
}

async function premiumWindow() {
  await wallet_refresh();
  const p = S.people[me.id];
  const el = modal('Vigram Premium', `<div class="center-text hero">${seal('#9b72e8', 'Premium')}<h2>Vigram Premium</h2><div class="mut">${premium(p) ? 'Активен до ' + new Date(p.premium_until).toLocaleDateString('ru-RU') : 'Фиолетовый значок и эмодзи на фоне профиля'}</div><div class="mut">Баланс: ⭐ ${stars ?? 0}</div></div>
    <button type="button" class="btn" data-d="30">1 месяц · ⭐ 250</button><button type="button" class="btn soft" data-d="365">1 год · ⭐ 2000</button>`);
  el.querySelectorAll('[data-d]').forEach(b => b.onclick = async () => {
    const {error} = await db.rpc('buy_premium', {days: +b.dataset.d});
    if (error) return toast(uiErr(error));
    delete S.people[me.id]; await people([me.id]); view(); toast('Premium подключён'); premiumWindow();
  });
}

async function marketWindow() {
  await wallet_refresh();
  const {data, error} = await db.from('gifts').select('*').order('id', {ascending: false}).limit(300);
  if (error) return toast(uiErr(error));
  const nft = data.filter(g => g.num && CAT[g.type]), lots = nft.filter(g => g.price && g.owner !== me.id), mine = nft.filter(g => g.owner === me.id);
  await people([...new Set(lots.map(g => g.owner))]);
  const card = (g, label) => `<button type="button" class="tile offer" data-g="${g.id}">${nftCard(g)}<span class="price">${label}</span></button>`;
  const el = modal('Маркет подарков', `<div class="center-text mut">Ваш баланс: ⭐ ${stars ?? 0}</div>
    <div class="cap">Продаются</div><div class="grid3 shop">${lots.map(g => card(g, '⭐ ' + g.price)).join('')}</div>${lots.length ? '' : '<p class="mut center-text">Пока никто ничего не выставил</p>'}
    <div class="cap">Мои NFT</div><div class="grid3 shop">${mine.map(g => card(g, g.price ? '⭐ ' + g.price : 'Продать')).join('')}</div>${mine.length ? '' : '<p class="mut center-text">Улучшите подарок до NFT, чтобы продать</p>'}`);
  el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => {
    const g = nft.find(x => x.id === +b.dataset.g), own = g.owner === me.id;
    const m = modal(`${CAT[g.type].n} #${g.num}`, own ? `<input id="cost" type="number" inputmode="numeric" min="1" max="100000" placeholder="Цена в звёздах" value="${g.price || ''}"><button type="button" class="btn" data-a="list">Выставить</button>${g.price ? '<button type="button" class="link red" data-a="off">Снять с продажи</button>' : ''}`
      : `<p class="center-text">Продавец: ${esc(S.people[g.owner]?.name || '')}</p><button type="button" class="btn" data-a="buy">Купить за ⭐ ${g.price}</button>`, false);
    m.querySelectorAll('[data-a]').forEach(x => x.onclick = async () => {
      const a = x.dataset.a, cost = a === 'list' ? Math.floor(+m.querySelector('#cost').value) : null;
      if (a === 'list' && !(cost >= 1 && cost <= 100000)) return toast('Цена от 1 до 100000');
      const r = a === 'buy' ? await db.rpc('buy_gift', {gid: g.id, cost: g.price}) : await db.rpc('list_gift', {gid: g.id, cost});
      if (r.error) return toast(uiErr(r.error));
      toast(a === 'buy' ? 'Подарок ваш' : 'Готово'); closeModal(); marketWindow();
    });
  });
}

async function askOwner() {
  const {data} = await db.from('profiles').select('*').eq('staff', 'owner').limit(1);
  const o = data?.[0];
  if (!o) return toast('Сначала выполните stage15.sql');
  if (o.id === me.id) return toast('Это вы: вопросы пользователей приходят вам в чаты');
  S.people[o.id] = o; closeModal(); openChat(o.id);
}
const textPage = (head, list) => modal(head, list.map(([h, t]) => `<div class="group pad"><div class="line"><div><b>${h}</b></div><div class="mut">${t}</div></div></div>`).join(''));
const featuresWindow = () => textPage('Возможности Vigram', [['Чаты', 'Фото, видео, файлы, голосовые, реакции, ответы, пересылка, закрепление'], ['Звонки', 'Аудио и видео, когда у обоих открыто приложение'], ['Группы и каналы', 'Админы, разрешения, медленный режим, ссылки-приглашения'], ['Подарки', 'Анимированные подарки, NFT и маркет'], ['Боты', 'Напишите VigFather, чтобы создать своего бота']]);
const policyWindow = () => textPage('Конфиденциальность', [['Что хранится', 'Почта, профиль, сообщения и файлы на сервере Supabase'], ['Шифрование', 'Связь с сервером защищена, но сквозного шифрования переписки нет'], ['Кто видит', 'Переписку в приложении видят участники чата. Панель владельца показывает пользователей, время захода, устройство и жалобы. Личные чаты она не показывает, но у владельца сервера есть технический доступ к базе'], ['Удаление', 'Свои сообщения можно удалить у всех']]);

/* кнопки новых разделов в настройках */
document.addEventListener('click', e => {
  const k = e.target.closest('[data-act]')?.dataset.act;
  ({premium: premiumWindow, market: marketWindow, ask: askOwner, features: featuresWindow, policy: policyWindow})[k]?.();
});
