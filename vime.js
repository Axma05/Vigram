/* ссылки vime://имя: ввод адреса, карточка со ссылкой, клики в сообщениях */
const VIME = /vime:\/\/([a-zA-Z0-9_]+)/g;

async function openVime(name) {
  const u = String(name).toLowerCase();
  const {data, error} = await db.from('chats').select('*').eq('username', u);
  if (error) return toast(gErr(error));
  const c = data?.[0]; if (!c) return toast('Канал не найден');
  document.querySelector('.story [data-x]')?.click(); closeModal();
  if (gById(c.id)) openGroup(c.id); else previewChat(c);
}

/* подсветка в личных чатах, группах, комментариях и ботах */
function vimeLinks(root) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), found = [];
  for (let n; (n = walk.nextNode());) {
    if (n.data.includes('vime://') && n.parentElement.closest('.msg,.line') && !n.parentElement.closest('.vime,textarea')) found.push(n);
  }
  for (const n of found) {
    const parts = n.data.split(VIME); if (parts.length < 2) continue;
    n.replaceWith(...parts.map((t, i) => {
      if (!(i % 2)) return document.createTextNode(t);
      const a = document.createElement('span'); a.className = 'vime'; a.setAttribute('role', 'link'); a.dataset.name = t; a.textContent = 'vime://' + t;
      return a;
    }));
  }
}
new MutationObserver(list_ => { for (const m of list_) for (const n of m.addedNodes) vimeLinks(n.nodeType === 1 ? n : m.target); })
  .observe(document.body, {childList: true, subtree: true});
document.addEventListener('click', e => {
  const a = e.target.closest?.('.vime'); if (!a) return;
  e.preventDefault(); e.stopPropagation(); openVime(a.dataset.name);
}, true);

/* проверка занятости при вводе адреса (создание и настройки) */
function vimeCheck(input, current) {
  const hint = document.createElement('p'); hint.className = 'hint vhint'; input.after(hint);
  let timer, seq = 0;
  input.addEventListener('input', () => {
    clearTimeout(timer); const n = ++seq, u = input.value.trim().toLowerCase();
    const say = (t, cls) => { hint.textContent = t; hint.className = 'hint vhint ' + (cls || ''); };
    if (!u || u === current) return say('');
    if (!/^[a-z0-9_]{4,32}$/.test(u)) return say('Латиница, цифры и _, от 4 до 32 символов', 'bad');
    say('Проверяем…');
    timer = setTimeout(async () => {
      const {data, error} = await db.from('chats').select('id').eq('username', u);
      if (n !== seq) return;
      if (error) return say('Не удалось проверить', 'bad');
      data.length ? say('Этот адрес занят', 'bad') : say(`Свободно: vime://${u}`, 'good');
    }, 350);
  });
}
new MutationObserver(() => {
  for (const id of ['gu', 'eu']) {
    const x = document.getElementById(id);
    if (!x || x.dataset.vime) continue;
    x.dataset.vime = '1'; vimeCheck(x, id === 'eu' ? x.value : '');
  }
}).observe(document.body, {childList: true, subtree: true});

/* ссылка в информации о канале */
const vInfo = groupInfo;
groupInfo = async id => {
  await vInfo(id);
  const c = gById(id), head = document.querySelector('#modal .uhead');
  if (!c?.username || !head) return;
  const url = 'vime://' + c.username;
  const card = document.createElement('div'); card.className = 'ucardx';
  card.innerHTML = `<div class="uinfo2 row"><span class="grow cut">${esc(url)}<small>Ссылка</small></span><button type="button" class="btn">Скопировать</button></div>`;
  (head.parentElement.querySelector('.utiles') || head).after(card);
  card.querySelector('.btn').onclick = () => copyText(url);
};
