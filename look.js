/* обои, авто-тема, размер шрифта, список устройств */
const WALLS = [['', 'Узор'], ['none', 'Без узора'], ['linear-gradient(160deg,#2b1055,#7b57c9)', 'Аметист'], ['linear-gradient(160deg,#0f2027,#2c5364)', 'Море'],
  ['linear-gradient(160deg,#134e4a,#65a30d)', 'Лес'], ['linear-gradient(160deg,#4a0d2e,#e5679b)', 'Закат'], ['linear-gradient(160deg,#000,#434343)', 'Графит']];
const root_ = document.documentElement;
function paintWall() {
  const w = store('vigram.wall') || '';
  w ? (root_.dataset.wall = '1') : delete root_.dataset.wall;
  root_.style.setProperty('--wall', w === 'none' ? 'none' : w.startsWith('data:image/jpeg;base64,') ? `url("${w}")` : w || 'none');
}
const paintFont = () => root_.style.setProperty('--fs', (store('vigram.font') || 16) + 'px');
const dark_ = matchMedia('(prefers-color-scheme: dark)');
const paintAuto = () => { if (flag('auto')) { root_.dataset.skin = dark_.matches ? 'dark' : 'light'; paintBar(); } };
dark_.addEventListener?.('change', paintAuto);
paintWall(); paintFont(); paintAuto();

const xLook = lookWindow;
lookWindow = () => {
  xLook();
  const box = document.querySelector('#modal .pad'); if (!box) return;
  box.querySelectorAll('[data-skin]').forEach(b => b.addEventListener('click', () => { store('vigram.auto', '0'); box.querySelector('#auto').checked = false; paintBar(); }));
  box.insertAdjacentHTML('beforeend', `<label class="set"><span class="grow">Тема как на телефоне</span><input type="checkbox" id="auto" ${flag('auto') ? 'checked' : ''}></label>
    <div class="group pad"><div class="cap">Размер текста: <b id="fv">${store('vigram.font') || 16}</b></div><input type="range" id="font" min="12" max="24" value="${store('vigram.font') || 16}"></div>
    <div class="group pad"><div class="cap">Обои чата</div><div class="walls">${WALLS.map(([v, n], i) => `<button type="button" data-w="${i}" style="background:${v && v !== 'none' ? v : 'var(--chat)'}">${n}</button>`).join('')}<button type="button" data-own>Своё фото</button></div></div>`);
  box.querySelector('#auto').onchange = e => { store('vigram.auto', e.target.checked ? '1' : '0'); if (e.target.checked) paintAuto(); else { root_.dataset.skin = store('vigram.look') || 'dark'; paintBar(); } };
  box.querySelector('#font').oninput = e => { store('vigram.font', e.target.value); box.querySelector('#fv').textContent = e.target.value; paintFont(); };
  box.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { store('vigram.wall', WALLS[+b.dataset.w][0]); paintWall(); toast('Обои: ' + b.textContent); });
  box.querySelector('[data-own]').onclick = () => pickFiles('image/*', false, async f => {
    if (!f[0]) return;
    let url;
    try {
      const blob = await shrinkImg(f[0]);
      url = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
    } catch (e) { return toast('Не удалось открыть фото'); }
    store('vigram.wall', url);
    if (store('vigram.wall') !== url) return toast('Фото слишком большое');
    paintWall(); toast('Обои установлены');
  });
};

const uaName = a => {
  a ||= '';
  const os = /Android/.test(a) ? 'Android' : /iPhone|iPad/.test(a) ? 'iPhone / iPad' : /Windows/.test(a) ? 'Windows' : /Mac OS/.test(a) ? 'Mac' : /Linux/.test(a) ? 'Linux' : 'Неизвестное устройство';
  const br = /Edg\//.test(a) ? 'Edge' : /YaBrowser/.test(a) ? 'Яндекс' : /OPR\//.test(a) ? 'Opera' : /Firefox/.test(a) ? 'Firefox' : /Chrome/.test(a) ? 'Chrome' : /Safari/.test(a) ? 'Safari' : '';
  return br ? `${os} · ${br}` : os;
};
const xDevices = devicesWindow;
devicesWindow = async () => {
  xDevices();
  const box = document.querySelector('#modal .pad'); if (!box) return;
  const {data, error} = await db.rpc('my_sessions');
  if (!box.isConnected) return;
  if (error || !Array.isArray(data)) return box.insertAdjacentHTML('beforeend', '<p class="mut">Чтобы видеть список устройств, выполните stage19.sql.</p>');
  box.insertAdjacentHTML('beforeend', `<div class="cap">Активные сеансы</div><div class="group">${data.map(s => `<div class="set"><span class="grow">${esc(uaName(s.agent))}<div class="mut">${s.current ? 'это устройство' : `${day(s.seen)}, ${hm(s.seen)}`}${s.ip ? ' · ' + esc(s.ip) : ''}</div></span>${s.current ? '' : `<button type="button" class="link red" data-end="${esc(s.id)}">Завершить</button>`}</div>`).join('')}</div>`);
  box.querySelectorAll('[data-end]').forEach(b => b.onclick = async () => {
    const r = await db.rpc('end_session', {sid: b.dataset.end});
    if (r.error) return toast(r.error.message);
    toast('Сеанс завершён'); devicesWindow();
  });
};
