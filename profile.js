/* Обложка, музыка в профиле и анимированные стикеры Vigram */
const COVERS = ['none', 'linear-gradient(160deg,#7b57c9,#2a1b52)', 'linear-gradient(160deg,#2f8fe0,#0b2545)', 'linear-gradient(160deg,#e8618c,#4a1630)', 'linear-gradient(160deg,#2fae6f,#08301f)', 'linear-gradient(160deg,#f29a1f,#5a2400)'];

function hero(p) {
  const deco = premium(p) && p.pattern ? `<div class="deco" aria-hidden="true">${Array.from({length: 14}, (_, i) => `<i style="left:${(i * 37 + 4) % 94}%;top:${(i * 53 + 6) % 80}%;animation-delay:${-i / 3}s">${esc(p.pattern)}</i>`).join('')}</div>` : '';
  if (p.music) queueMicrotask(loadMusic);
  return `<div class="center-text hero ${p.cover ? 'covered' : ''}" style="background:${COVERS[p.cover || 0]}">${deco}${avatar(p, true)}<h2>${esc(p.name)}${badge(p)}</h2><div class="mut">${p.status ? esc(p.status) : '@' + esc(p.username)}</div>
    ${p.music ? `<div class="music"><div class="cut">🎵 ${esc(p.music_name || 'Моя музыка')}</div><audio controls preload="none" data-music="${esc(p.music)}"></audio></div>` : ''}</div>`;
}
async function loadMusic() {
  for (const a of document.querySelectorAll('audio[data-music]:not([src])')) {
    const {data} = await db.storage.from('media').createSignedUrls([a.dataset.music], 3600);
    if (data?.[0]?.signedUrl) a.src = data[0].signedUrl;
  }
}
/* блок настроек в окне «Аккаунт»: всё сохраняется сразу */
function profileExtras(el) {
  const p = S.people[me.id];
  el.querySelector('.pad').insertAdjacentHTML('beforeend', `<div class="cap">Обложка профиля</div><div class="covers">${COVERS.map((c, i) => `<button type="button" data-c="${i}" class="${(p.cover || 0) === i ? 'on' : ''}" style="background:${c}">${i ? '' : '✕'}</button>`).join('')}</div>
    <div class="cap">Эмодзи на фоне (Premium)</div><input id="fpat" maxlength="4" placeholder="${premium(p) ? 'Например ⭐' : 'Нужен Premium'}" value="${esc(p.pattern || '')}" ${premium(p) ? '' : 'disabled'}>
    <div class="cap">Музыка в профиле</div><div class="mut cut" id="mname">${esc(p.music_name || 'Не выбрана')}</div>
    <label class="btn soft center-text">Выбрать песню (до 20 МБ)<input type="file" accept="audio/*" hidden id="mfile"></label>
    ${p.music ? '<button type="button" class="link red" id="mdel">Убрать музыку</button>' : ''}`);
  const save = async patch => {
    const {data, error} = await db.from('profiles').update(patch).eq('id', me.id).select().single();
    if (error) { toast(/column|schema|policy|mime/i.test(error.message) ? 'Сначала выполните stage11.sql' : error.message); return false; }
    S.people[me.id] = data; view(); toast('Сохранено'); return true;
  };
  el.querySelectorAll('[data-c]').forEach(b => b.onclick = async () => {
    if (await save({cover: +b.dataset.c})) el.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('on', x === b));
  });
  el.querySelector('#fpat').onchange = e => save({pattern: e.target.value.trim() || null});
  el.querySelector('#mfile').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    if (f.size > 20 * 1024 * 1024) return toast('Файл больше 20 МБ');
    const path = `${me.id}/music/${Date.now()}.${(f.name.split('.').pop() || 'mp3').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp3'}`, old = S.people[me.id].music;
    toast('Загрузка…');
    const up = await db.storage.from('media').upload(path, f, {contentType: f.type || 'audio/mpeg'});
    if (up.error) return toast(needSql(up.error));
    const name = f.name.replace(/\.[^.]+$/, '').slice(0, 100);
    if (await save({music: path, music_name: name})) { el.querySelector('#mname').textContent = name; if (old) db.storage.from('media').remove([old]); }
  };
  el.querySelector('#mdel')?.addEventListener('click', async () => {
    const old = S.people[me.id].music;
    if (await save({music: null, music_name: null})) { db.storage.from('media').remove([old]); closeModal(); }
  });
}

/* ---------- стикеры: фиолетовый Виг, нарисован для Vigram ---------- */
const eye = x => `<circle cx="${x}" cy="52" r="6" fill="#22123f"/><circle cx="${x + 2}" cy="50" r="2" fill="#fff"/>`;
const arc = d => `<path d="${d}" fill="none" stroke="#22123f" stroke-width="4" stroke-linecap="round"/>`;
const heartAt = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 8C-14-2-10-14 0-6C10-14 14-2 0 8z" fill="#ff4f7b"/>`;
const STICKERS = {
  hi: ['wave', eye(38) + eye(62) + arc('M38 68q12 12 24 0') + '<circle class="hand" cx="88" cy="46" r="9" fill="#a883f5"/>'],
  love: ['beat', heartAt(38, 52, .9) + heartAt(62, 52, .9) + arc('M38 68q12 12 24 0') + '<g class="up">' + heartAt(84, 24, .8) + heartAt(16, 30, .6) + '</g>'],
  lol: ['shake', arc('M31 54l8-7 8 7') + arc('M53 54l8-7 8 7') + '<path d="M34 64h32q-2 20-16 20t-16-20z" fill="#22123f"/>'],
  cry: ['sad', eye(38) + eye(62) + arc('M40 76q10-10 20 0') + '<path class="drop" d="M34 60q-9 13 0 16q9-3 0-16z" fill="#6fd0ff"/><path class="drop" d="M66 60q-9 13 0 16q9-3 0-16z" fill="#6fd0ff"/>'],
  cool: ['nod', '<path d="M26 45h48l-3 13q-10 7-18-2l-3-5-3 5q-8 9-18 2z" fill="#14101f"/>' + arc('M40 70q12 8 22-2')],
  angry: ['shake', arc('M30 42l15 7M70 42l-15 7') + eye(39) + eye(61) + arc('M39 75q11-9 22 0')],
  sleep: ['breath', arc('M32 53h13M55 53h13') + '<circle cx="50" cy="72" r="5" fill="#22123f"/><text class="up" x="72" y="24" font-size="17" font-weight="700" fill="#cdb8ff">Zz</text>'],
  party: ['jump', eye(38) + eye(62) + '<path d="M36 66q14 20 28 0z" fill="#22123f"/><path d="M38 22L54-2l10 26z" fill="#ffc531"/><g class="up"><circle cx="14" cy="24" r="4" fill="#ff4f7b"/><circle cx="86" cy="18" r="4" fill="#3ad18b"/><circle cx="90" cy="62" r="3" fill="#4ea0ff"/></g>']
};
const sticker = k => `<svg class="sticker ${STICKERS[k][0]}" viewBox="-4 -6 108 108" role="img" aria-label="Стикер"><g class="all"><path d="M50 14c26 0 38 20 38 44 0 22-16 34-38 34S12 80 12 58c0-24 12-44 38-44z" fill="#9b72e8"/><ellipse cx="32" cy="32" rx="9" ry="6" fill="#fff" opacity=".35" transform="rotate(-35 32 32)"/>${STICKERS[k][1]}</g></svg>`;
const stickerKey = m => !m.media && /^\[s:(\w+)\]$/.exec(m.body)?.[1];
const preview = body => /^\[s:\w+\]$/.test(body || '') ? 'Стикер' : body;
function stickerPicker(picker) {
  picker.insertAdjacentHTML('afterbegin', `<div class="stickers">${Object.keys(STICKERS).map(k => `<button type="button" data-s="${k}">${sticker(k)}</button>`).join('')}</div>`);
  picker.querySelector('.stickers').onclick = async e => {
    const k = e.target.closest('[data-s]')?.dataset.s; if (!k) return;
    e.stopPropagation(); picker.hidden = true;
    const body = `[s:${k}]`, peer = S.peer;
    const {data, error} = S.group ? await db.from('posts').insert({chat_id: S.group, body}) : await db.from('messages').insert({recipient: peer, body}).select().single();
    if (error) return toast(error.message);
    if (S.group) postsLoad(true); else { upsert(data); feed(true); list(); }
  };
}
