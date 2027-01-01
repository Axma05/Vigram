/* расширенная панель владельца: сводка, публичные чаты, рассылка, звёзды, поиск */
const oErr = e => /schema cache|does not exist|Could not find/.test(e.message) ? 'Сначала выполните stage21.sql в Supabase' : e.message;
const OWN = [['stats', 'Сводка'], ['chats', 'Чаты'], ['send', 'Рассылка']];
const oAdmin = adminWindow;
const tabsHtml = tab => [['users', 'Пользователи'], ['reports', 'Жалобы'], ...OWN].map(([k, t]) => `<button class="${tab === k ? 'on' : ''}" data-t="${k}">${t}</button>`).join('');
const bind = el => el.querySelectorAll('.owntabs [data-t]').forEach(b => b.onclick = () => adminWindow(b.dataset.t));
adminWindow = async (tab = 'users') => {
  const owner = S.people[me.id]?.staff === 'owner';
  if (!owner || !OWN.some(x => x[0] === tab)) {
    await oAdmin(tab);
    const el = document.querySelector('#modal .pad'); if (!el || !owner) return;
    const chips = el.querySelector('.chips'); chips.classList.add('owntabs', 'tabs'); chips.innerHTML = tabsHtml(tab); bind(el);
    if (tab !== 'users') return;
    chips.insertAdjacentHTML('afterend', '<input placeholder="Поиск по имени или логину">');
    const cards = [...el.querySelectorAll('.group.pad')].filter(c => c.querySelector('[data-staff]'));
    chips.nextElementSibling.oninput = e => { const q = e.target.value.toLowerCase(); cards.forEach(c => c.hidden = !c.querySelector('b').textContent.toLowerCase().includes(q)); };
    cards.forEach(c => { const id = c.querySelector('[data-staff]').dataset.staff; c.insertAdjacentHTML('beforeend', '<button type="button" class="btn soft">Начислить звёзды</button>'); c.lastElementChild.onclick = () => { S.people[id] ||= {name: c.querySelector('b').textContent}; grantWindow(id); }; });
    return;
  }
  const el = modal('Панель владельца', `<div class="chips tabs owntabs">${tabsHtml(tab)}</div><div class="obody"></div>`); bind(el);
  const body = el.querySelector('.obody');
  if (tab === 'stats') {
    const {data, error} = await db.rpc('owner_stats');
    if (error) return body.textContent = oErr(error);
    body.innerHTML = `<div class="grid2">${[['users', 'пользователей'], ['online', 'в сети'], ['today', 'заходили за сутки'], ['new', 'новых за неделю'], ['messages', 'сообщений'], ['posts', 'постов в группах'], ['groups', 'групп'], ['channels', 'каналов'], ['bots', 'ботов'], ['gifts', 'подарков'], ['stars', 'звёзд на руках'], ['premium', 'с Premium']]
      .map(([k, n]) => `<div class="group pad center-text"><div class="big">${Number(data[k]) || 0}</div><div class="mut">${n}</div></div>`).join('')}</div>`;
  }
  if (tab === 'chats') {
    const {data, error} = await db.rpc('owner_chats');
    if (error) return body.textContent = oErr(error);
    body.innerHTML = '<p class="mut">Только публичные группы и каналы. Частные здесь не показываются.</p>' + (data.map(c => `<div class="group pad"><div class="row"><b class="grow cut">${esc(c.title)}</b><span class="mut">${c.kind === 'group' ? 'группа' : 'канал'} · ${c.members}</span></div><div class="mut">@${esc(c.username)}</div><button type="button" class="link red" data-del="${c.id}">Удалить</button></div>`).join('') || '<p class="mut center-text">Пока нет</p>');
    body.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      if (!confirm('Удалить этот чат для всех? Вернуть будет нельзя.')) return;
      const r = await db.rpc('owner_delete_chat', {c: +b.dataset.del}); if (r.error) return toast(oErr(r.error)); toast('Удалён'); adminWindow('chats');
    });
  }
  if (tab === 'send') {
    body.innerHTML = '<p class="mut">Сообщение от вашего имени придёт всем пользователям в личный чат.</p><textarea id="bc" rows="5" maxlength="2000" placeholder="Текст объявления"></textarea><button type="button" class="btn">Отправить всем</button>';
    body.querySelector('.btn').onclick = async e => {
      const t = body.querySelector('#bc').value.trim(); if (!t || !confirm('Отправить всем?')) return;
      e.target.disabled = true;
      const r = await db.rpc('owner_broadcast', {txt: t});
      e.target.disabled = false;
      if (r.error) return toast(oErr(r.error));
      body.querySelector('#bc').value = ''; toast('Отправлено: ' + r.data);
    };
  }
};
