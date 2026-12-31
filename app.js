'use strict';
const root = document.getElementById('root');
const cfg = window.VIGRAM_CONFIG || {};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = s => root.querySelector(s);
const hm = t => new Date(t).toLocaleTimeString('ru-RU', {hour:'2-digit', minute:'2-digit'});
let svNo = 0;
const svRaw = b => `<svg class="art" viewBox="0 0 100 100" aria-hidden="true">${b}</svg>`;
// у каждой картинки свои id градиентов, иначе скрытые копии ломают видимые
const sv = b => { const n = ++svNo; return svRaw(b).replace(/id="(\w+)"/g, `id="$1-${n}"`).replace(/url\(#(\w+)\)/g, `url(#$1-${n})`); };
const grad = (id,a,b) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
const CAT = {
  crown:{n:'Корона Premium',p:150,s:1000,a:'<path d="M14 72L8 30l24 18l18-32l18 32l24-18l-6 42z" fill="#ffd34d" stroke="#c98a00" stroke-width="3" stroke-linejoin="round"/><rect x="14" y="74" width="72" height="12" rx="4" fill="#e0a010"/><g fill="#9b72e8"><circle cx="50" cy="56" r="7"/><circle cx="28" cy="62" r="4"/><circle cx="72" cy="62" r="4"/></g>'},
 sweetheart:{n:'Сердце с бантом',p:15,s:60000,a:'<path d="M50 88C10 60 8 30 28 20q14-6 22 10q8-16 22-10c20 10 18 40-22 68z" fill="#f4485e"/><path d="M14 66L86 34" stroke="#ffc83d" stroke-width="9"/><path d="M50 50q-30-22-24 4q10 6 24-4q14 26 24 10q2-22-24-10" fill="#ffd257"/>'},
 box:{n:'Коробка с сюрпризом',p:25,s:40000,a:'<rect x="20" y="42" width="60" height="48" rx="6" fill="#f0a21c"/><rect x="14" y="30" width="72" height="18" rx="5" fill="#ffc23d"/><path d="M50 30v60" stroke="#e23b52" stroke-width="12"/><path d="M50 30q-30-28-20 0q10 4 20 0q10 4 20 0q10-28-20 0" fill="#e23b52"/>'},
 bouquet:{n:'Букет тюльпанов',p:50,s:20000,a:'<path d="M50 90L30 40M50 90V34M50 90l20-50" stroke="#35a35a" stroke-width="5"/><circle cx="30" cy="32" r="13" fill="#ff5d8f"/><circle cx="50" cy="22" r="14" fill="#ffc93c"/><circle cx="70" cy="32" r="13" fill="#c65bff"/>'},
 ring:{n:'Кольцо с камнем',p:100,s:8000,a:'<circle cx="50" cy="62" r="28" fill="none" stroke="#f2c14e" stroke-width="10"/><path d="M36 26l8-12h12l8 12l-14 16z" fill="#6fdcff"/>'},
 diamond:{n:'Бриллиант',p:100,s:4000,a:'<path d="M28 20h44l18 22l-40 46l-40-46z" fill="#45b8ff"/><path d="M10 42h80M28 20l22 68l22-68" stroke="#d6f4ff" stroke-width="2" fill="none"/>'},
 bear:{n:'Мишка Vigram',p:15,s:50000,a:'<g fill="#b9742e"><circle cx="27" cy="20" r="12"/><circle cx="73" cy="20" r="12"/><ellipse cx="50" cy="70" rx="24" ry="22"/><ellipse cx="24" cy="64" rx="9" ry="16" transform="rotate(35 24 64)"/><ellipse cx="76" cy="64" rx="9" ry="16" transform="rotate(-35 76 64)"/><circle cx="31" cy="87" r="12"/><circle cx="69" cy="87" r="12"/><ellipse cx="50" cy="35" rx="28" ry="25"/></g><g fill="#f4c77f"><ellipse cx="50" cy="43" rx="13" ry="10"/><ellipse cx="50" cy="73" rx="14" ry="14"/><circle cx="31" cy="88" r="6"/><circle cx="69" cy="88" r="6"/></g><g fill="#2a1608"><circle cx="39" cy="30" r="3.5"/><circle cx="61" cy="30" r="3.5"/><ellipse cx="50" cy="39" rx="4.5" ry="3"/></g><path d="M50 56l-13-6v12zM50 56l13-6v12z" fill="#8c52d9"/>'},
 rose:{n:'Роза',p:25,s:50000,a:grad('gr','#ff6b81','#c2113b')+'<path d="M50 52V92" stroke="#2e9e55" stroke-width="5"/><path d="M50 76q-20 2-24-14q20-2 24 14M50 70q18 0 22-15q-19-2-22 15" fill="#3cbf6a"/><path d="M26 26q12 6 24-16q12 22 24 16q4 32-24 32t-24-32z" fill="url(#gr)"/><path d="M36 30q14 18 28 0q-4 22-14 22t-14-22z" fill="#ff8fa0"/>'},
 cake:{n:'Тортик',p:50,s:25000,a:grad('gc','#ffb4d0','#f2619c')+'<rect x="18" y="48" width="64" height="38" rx="8" fill="url(#gc)"/><path d="M18 56q8 14 16 0t16 0t16 0t16 0v-8q0-8-8-8H26q-8 0-8 8z" fill="#fff3e0"/><rect x="46" y="20" width="8" height="22" rx="3" fill="#4fb3ff"/><path d="M50 4q9 11 0 16q-9-5 0-16" fill="#ffc53d"/><path d="M14 90h72" stroke="#cfd8e3" stroke-width="5" stroke-linecap="round"/>'},
 racket:{n:'Ракетка Vigram',p:100,s:15000,a:grad('gk','#53d3ff','#2563eb')+'<g transform="rotate(35 50 50)"><ellipse cx="50" cy="34" rx="25" ry="30" fill="#ffffff22" stroke="url(#gk)" stroke-width="7"/><path d="M36 14v40M45 7v54M55 7v54M64 14v40M28 24h44M25 35h50M28 46h44" stroke="#dbeafe" stroke-width="1.2"/><path d="M50 64v10" stroke="#2563eb" stroke-width="7"/><rect x="44" y="72" width="12" height="26" rx="5" fill="#1e293b"/></g><circle cx="22" cy="72" r="10" fill="#d7f540"/>'},
 orb:{n:'Хрустальный Шар',p:150,s:10000,a:grad('go','#d9f4ff','#7c5cff')+'<path d="M24 92h52L66 72H34z" fill="#8a5a2b"/><circle cx="50" cy="44" r="34" fill="url(#go)"/><path d="M28 40q3-18 22-22" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M60 34l3 9l9 3l-9 3l-3 9l-3-9l-9-3l9-3z" fill="#fff"/>'},
 cap:{n:'Кибер-Кепка',p:250,s:7000,a:grad('gp','#22d3ee','#9333ea')+'<path d="M16 62q0-38 34-38t34 38z" fill="url(#gp)"/><path d="M14 62h56q24 2 24 16q-30-8-80-6z" fill="#171b34"/><path d="M22 52h56" stroke="#67f7ff" stroke-width="4"/><path d="M50 24v28M36 28q-8 10-8 24" stroke="#ffffff66" fill="none" stroke-width="2"/><circle cx="50" cy="23" r="4" fill="#67f7ff"/>'},
 rocket:{n:'Ракета',p:300,s:6000,a:grad('gt','#fff','#9fb6d4')+'<path d="M50 6q24 22 18 62H32Q26 28 50 6z" fill="url(#gt)"/><circle cx="50" cy="36" r="10" fill="#3390ec" stroke="#23456b" stroke-width="3"/><path d="M33 50L16 74l18-4zM67 50l17 24l-18-4z" fill="#f4516c"/><path d="M39 70q11 34 22 0z" fill="#ffb02e"/>'},
 frog:{n:'Золотая Лягушка',p:500,s:5000,a:grad('gf','#ffe27a','#c98a00')+'<path d="M32 30l-2-22l11 10l9-14l9 14l11-10l-2 22z" fill="#ffd23f" stroke="#a86f00" stroke-width="2"/><ellipse cx="50" cy="66" rx="34" ry="27" fill="url(#gf)"/><circle cx="30" cy="43" r="12" fill="url(#gf)"/><circle cx="70" cy="43" r="12" fill="url(#gf)"/><circle cx="30" cy="43" r="4.5" fill="#3b2600"/><circle cx="70" cy="43" r="4.5" fill="#3b2600"/><path d="M34 68q16 12 32 0" stroke="#7a4e00" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="24" cy="90" rx="13" ry="6" fill="#c98a00"/><ellipse cx="76" cy="90" rx="13" ry="6" fill="#c98a00"/>'},
 cup:{n:'Кубок Чемпиона',p:750,s:2000,a:grad('gu','#fff0a3','#e09b10')+'<path d="M28 12h44v24q0 26-22 28q-22-2-22-28z" fill="url(#gu)"/><path d="M28 20H14q0 26 20 28M72 20h14q0 26-20 28" stroke="#e0a21c" stroke-width="6" fill="none"/><path d="M45 62h10v16H45z" fill="#c98a00"/><rect x="28" y="78" width="44" height="14" rx="3" fill="#5b3a1a"/><path d="M50 22l4 9l10 1l-7 7l2 10l-9-5l-9 5l2-10l-7-7l10-1z" fill="#fff"/>'},
 heart:{n:'Алмазное Сердце',p:1000,s:1000,a:grad('gh','#c9fbff','#2f8cff')+'<path d="M50 90L8 44Q4 18 28 16q14 0 22 13q8-13 22-13q24 2 20 28z" fill="url(#gh)"/><path d="M8 44h84L50 90zM28 16L38 44L50 29L62 44L72 16M38 44l12 46l12-46" stroke="#fff" stroke-width="1.6" fill="none"/>'}
};

const hue = id => [...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % 7;
const photo = p => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.avatar || '') ? `<img src="${p.avatar}" alt="">` : '';
const avatar = (p, big) => p.id === me.id && !big ? '<span class="av c0">★</span>' : `<span class="av c${hue(p.id)} ${big ? 'lg' : ''}">${photo(p) || esc(p.name[0].toUpperCase())}</span>`;
const flag = k => store('vigram.' + k) === '1';
const chatSet = k => { try { return new Set(JSON.parse(store(`vigram.${k}.${me.id}`) || '[]')); } catch (e) { return new Set(); } };
const toggleSet = (k, id) => { const x = chatSet(k); x.delete(id) || x.add(id); store(`vigram.${k}.${me.id}`, JSON.stringify([...x])); };
const title = p => p.id === me.id ? 'Избранное' : p.name;
const RAR = {common: 'Обычный', rare: 'Редкий', epic: 'Эпический', legendary: 'Легендарный'};
const BACK = {'Сапфир': ['#4aa8ff','#12377a'], 'Аметист': ['#b877ff','#3c1a78'], 'Изумруд': ['#3fd69a','#0b5641'], 'Рубин': ['#ff6f7d','#7a1029'], 'Оникс': ['#6b7280','#111318'], 'Янтарь': ['#ffc14d','#8a4b00']};
const pic = k => typeof Gifts3D !== 'undefined' && Gifts3D.ok && k !== 'crown' ? `<canvas class="art g3d" data-g3d="${esc(k)}" role="img" aria-label="${esc(CAT[k]?.n || '')}"></canvas>` : sv(CAT[k]?.a || '');
const premium = p => p.premium_until && new Date(p.premium_until) > new Date();
const seal = (color, label) => `<svg class="prem" viewBox="0 0 24 24" role="img" aria-label="${label}"><path d="M23.5 12.0L23.1 12.9L22.1 13.6L21.0 14.2L20.5 14.8L20.6 15.6L21.1 16.6L21.5 17.8L21.3 18.8L20.5 19.2L19.2 19.2L18.0 19.1L17.2 19.2L16.8 19.9L16.6 21.1L16.3 22.3L15.6 22.9L14.6 22.8L13.6 22.1L12.7 21.3L12.0 20.9L11.3 21.3L10.4 22.1L9.4 22.8L8.4 22.9L7.7 22.3L7.4 21.1L7.2 19.9L6.8 19.2L6.0 19.1L4.8 19.2L3.5 19.2L2.7 18.8L2.5 17.8L2.9 16.6L3.4 15.6L3.5 14.8L3.0 14.2L1.9 13.6L0.9 12.9L0.5 12.0L0.9 11.1L1.9 10.4L3.0 9.8L3.5 9.2L3.4 8.4L2.9 7.4L2.5 6.2L2.7 5.2L3.5 4.8L4.8 4.8L6.0 4.9L6.8 4.8L7.2 4.1L7.4 2.9L7.7 1.7L8.4 1.1L9.4 1.2L10.4 1.9L11.3 2.7L12.0 3.1L12.7 2.7L13.6 1.9L14.6 1.2L15.6 1.1L16.3 1.7L16.6 2.9L16.8 4.1L17.2 4.8L18.0 4.9L19.2 4.8L20.5 4.8L21.3 5.2L21.5 6.2L21.1 7.4L20.6 8.4L20.5 9.2L21.0 9.8L22.1 10.4L23.1 11.1z" fill="${color}"/><path d="M7.5 12.3l3 3 6-6.3" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const badge = p => p.staff === 'admin' ? seal('#2f9bf0', 'Админ') : p.staff === 'owner' ? seal('#9b72e8', 'Владелец') : premium(p) ? seal('#9b72e8', 'Premium') : nftBadge(p);
const nftBadge = p => { const g = p.worn && gifts[p.worn]; return g && g.owner === p.id && g.num ? `<span class="badge-nft" style="--a:${BACK[g.backdrop]?.[0]};--b:${BACK[g.backdrop]?.[1]}">${sv(CAT[g.type].a)}</span>` : ''; };
function nftCard(g) {
  const c = CAT[g.type], [a, b] = BACK[g.backdrop] || BACK['Сапфир'];
  return `<span class="nft ${g.rarity}" style="--a:${a};--b:${b}"><span class="pattern">${`<i>${esc(g.symbol)}</i>`.repeat(12)}</span>${pic(g.type)}<b>${c.n}</b><small>#${g.num} · ${RAR[g.rarity]}</small></span>`;
}
const art = g => g.num ? nftCard(g) : `<span class="plain">${pic(g.type)}<b>${CAT[g.type].n}</b></span>`;
const day = t => new Date(t).toLocaleDateString('ru-RU', {day: 'numeric', month: 'long'});
const tail = '<svg class="tl" viewBox="0 0 9 18" aria-hidden="true"><path d="M9 0C8.6 8 6 13 .6 16.4C-.3 17 0 18 1.2 18H9z"/></svg>';
let gifts = {}, stars = null;
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; };
document.documentElement.dataset.skin = store('vigram.look') || 'dark';
document.documentElement.classList.toggle('calm', store('vigram.calm') === '1');
document.documentElement.style.setProperty('--r', (store('vigram.radius') || 17) + 'px');
const svg = d => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  chats: svg('<path d="M4 5h13v10H9l-5 4zM17 9h3v11l-4-3h-6"/>'), contacts: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.5 19c1-3 10-3 11 0"/>'),
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'), user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-7 15-7 16 0"/>'),
  star: svg('<path d="M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2-5.6-3.2-5.6 3.2 1.3-6.2L3 9.500l6.300-.7z"/>'), gift: svg('<path d="M4 9h16v4H4zM6 13v8h12v-8M12 9v12M12 9C9 3 4 6 8 9M12 9c3-6 8-3 4 0"/>'),
  bell: svg('<path d="M6 16V10a6 6 0 0112 0v6l2 2H4zM10 21h4"/>'), lock: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>'), device: svg('<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8"/>'), data: svg('<path d="M12 3a9 9 0 109 9h-9z"/>'), bolt: svg('<path d="M13 2L4 14h7l-1 8 10-13h-7z"/>'), help: svg('<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 115 0c0 2-2.5 2-2.5 4M12 17v.5"/>'), brush: svg('<path d="M4 5h16v11H9l-5 4z"/>'), save: svg('<path d="M6 3h12v18l-6-4-6 4z"/>'), out: svg('<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>'), back: svg('<path d="M19 12H5M11 6l-6 6 6 6"/>')
};
/* новые залитые значки меню */
const solid = d => `<svg class="ico solid" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd">${d}</svg>`;
Object.assign(I, {
  chats: solid('<path d="M10 3c4.700 0 8.500 3 8.500 6.800s-3.800 6.800-8.500 6.800c-.9 0-1.800-.1-2.600-.3L3 18.500l1.300-3.6C2.300 13.600 1.500 11.800 1.500 9.800 1.500 6 5.300 3 10 3z"/><path d="M20 10.500c1.600 1.100 2.500 2.700 2.500 4.400 0 1.500-.7 2.900-1.900 3.900l1 2.9-3.6-1.700c-.6.100-1.200.2-1.900.2-2 0-3.800-.6-5-1.600 5.200-.3 9.300-3.700 8.900-8.100z"/>'),
  contacts: solid('<circle cx="9" cy="7.500" r="4.500"/><path d="M1 20c0-4.500 3.600-6.500 8-6.500s8 2 8 6.500q0 1-1 1H2q-1 0-1-1z"/><circle cx="17.500" cy="9" r="3"/><path d="M18 14c3 .3 5 2 5 5q0 1-1 1h-3.500c0-2.500-.8-4.500-2.500-5.700z"/>'),
  gear: solid('<path d="M10 2h4l.6 2.6 1.6.7 2.300-1.4 2.8 2.800-1.400 2.3.7 1.6L23 11v4l-2.400.6-.7 1.6 1.400 2.300-2.8 2.8-2.300-1.400-1.6.7L14 24h-4l-.6-2.4-1.600-.7-2.3 1.4-2.800-2.8 1.4-2.3-.7-1.6L1 15v-4l2.400-.4.7-1.6-1.400-2.300 2.800-2.8 2.300 1.4 1.600-.7zM12 9a4 4 0 100 8 4 4 0 000-8z" transform="translate(0 -1)"/>'),
  user: solid('<path d="M12 1.500a10.500 10.500 0 100 21 10.500 10.500 0 000-21zm0 4a3.800 3.800 0 110 7.600 3.800 3.800 0 010-7.600zm0 15a8.500 8.500 0 01-6.3-2.800c1.300-2.200 3.600-3.200 6.300-3.2s5 1 6.300 3.200a8.500 8.500 0 01-6.300 2.800z"/>'),
  star: solid('<path d="M12 2q.8 0 1.200.9l2.300 4.900 5.300.7q1.800.4.600 1.800l-3.900 3.700 1 5.300q.2 1.800-1.5 1.100L12 17.800l-5 2.600q-1.700.7-1.500-1.100l1-5.300L2.600 10.300q-1.200-1.4.6-1.800l5.3-.7 2.3-4.9q.4-.9 1.200-.9z"/>'),
  gift: solid('<path d="M7.500 2C9.500 2 11 3.600 12 5.500 13 3.600 14.500 2 16.500 2a2.800 2.800 0 012 5H21q1 0 1 1v3H13V7h-2v4H2V8q0-1 1-1h2.500a2.800 2.800 0 012-5zm0 2a1 1 0 000 2.500H10C9.300 5 8.500 4 7.500 4zm9 0c-1 0-1.800 1-2.500 2.500h2.500a1.200 1.200 0 000-2.500zM3 13h8v9H5q-2 0-2-2zm10 0h8v7q0 2-2 2h-6z"/>'),
  bell: solid('<path d="M12 2a7 7 0 017 7v5l2 3q.5 1.500-1 1.5H4q-1.500 0-1-1.5l2-3V9a7 7 0 017-7zm-3 18h6a3 3 0 01-6 0z"/>'),
  lock: solid('<path d="M12 2a5 5 0 015 5v3h1q2 0 2 2v8q0 2-2 2H6q-2 0-2-2v-8q0-2 2-2h1V7a5 5 0 015-5zm0 2a3 3 0 00-3 3v3h6V7a3 3 0 00-3-3zm0 9.500a2 2 0 00-1 3.700V19h2v-1.800a2 2 0 00-1-3.700z"/>'),
  device: solid('<path d="M4 4h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V6q0-2 2-2zM8 19h8v2H8z"/>'),
  data: solid('<path d="M10 3v11h11a10 10 0 11-11-11zM13 2a9 9 0 019 9h-9z"/>'),
  bolt: solid('<path d="M13.500 1L4 13.500q-.5 1 .5 1H11l-1.500 8.500L20 10q.5-1-.5-1H13z"/>')
});
/* каждый ⭐ в интерфейсе заменяется живой звездой (не трогаем текст пользователей) */
function starify(node) {
  if (node.nodeType === 1) { const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT), found = []; while (w.nextNode()) found.push(w.currentNode); return found.forEach(starify); }
  if (node.nodeType !== 3 || !node.data.includes('⭐') || !node.parentElement || node.parentElement.closest('.msg>span:not(.meta), textarea, input, .cut')) return;
  const parts = node.data.split('⭐'), frag = document.createDocumentFragment();
  parts.forEach((t, i) => { if (i) { const s = document.createElement('i'); s.className = 'st'; s.setAttribute('aria-label', 'звёзд'); frag.append(s); } frag.append(t); });
  node.replaceWith(frag);
}
new MutationObserver(list => list.forEach(m => m.type === 'characterData' ? starify(m.target) : m.addedNodes.forEach(starify))).observe(document.body, {childList: true, subtree: true, characterData: true});
const row = (act, color, icon, name, sub) => `<button class="set" data-act="${act}"><span class="sq" style="background:${color}">${I[icon]}</span><span class="grow"><div>${name}</div><div class="mut">${sub}</div></span></button>`;
let reactChannel = null;
let db, me = null, channel = null, mode = 'in';
let S = {tab: 'chats', msgs: [], people: {}, peer: null, q: '', found: [], reply: null, edit: null, sel: null};

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});

if (!cfg.url || !cfg.key) screen('Осталось подключить сервер', 'Откройте файл config.js и вставьте адрес и публичный ключ проекта Supabase. Инструкция в README.txt.');
else if (!window.supabase) screen('Нет соединения', 'Не удалось загрузить библиотеку. Проверьте интернет и обновите страницу.');
else {
  db = window.supabase.createClient(cfg.url, cfg.key);
  db.auth.onAuthStateChange((_e, session) => setTimeout(() => {
    const u = session?.user || null;
    if (u?.id === me?.id && (u || root.querySelector('form'))) return;
    me = u; u ? start() : stop();
  }, 0));
}
function screen(title, text) { root.innerHTML = `<div class="center"><div class="card"><img src="icon-192.png" alt=""><h2>${title}</h2><p>${text}</p></div></div>`; }

/* ---------- registration and sign-in ---------- */
function auth() {
  const up = mode === 'up';
  root.innerHTML = `<div class="center"><form class="card"><img src="icon-192.png" alt=""><h2>${up ? 'Регистрация' : 'Вход в Vigram'}</h2>
    ${up ? '<input name="name" placeholder="Имя" maxlength="50" required><input name="username" placeholder="Логин: латиница, цифры, _" pattern="[A-Za-z0-9_]{3,20}" autocapitalize="off" required>' : ''}
    <input name="email" type="email" placeholder="Email" autocomplete="email" required>
    <input name="password" type="password" placeholder="Пароль, от 8 символов" minlength="8" autocomplete="${up ? 'new-password' : 'current-password'}" required>
    ${up ? '<div class="mut">Владелец Vigram видит время входа и тип устройства. Переписка не зашифрована сквозным шифрованием.</div>' : ''}<div class="err"></div><button class="btn">${up ? 'Создать аккаунт' : 'Войти'}</button>
    <button type="button" class="link">${up ? 'У меня уже есть аккаунт' : 'Зарегистрироваться'}</button></form></div>`;
  $('.link').onclick = () => { mode = up ? 'in' : 'up'; auth(); };
  $('form').onsubmit = async e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target)), err = $('.err'), btn = $('.btn');
    btn.disabled = true; err.textContent = '';
    const res = up
      ? await db.auth.signUp({email: f.email, password: f.password, options: {data: {name: f.name.trim(), username: f.username.toLowerCase()}}})
      : await db.auth.signInWithPassword({email: f.email, password: f.password});
    btn.disabled = false;
    if (res.error) err.textContent = /database error/i.test(res.error.message) ? 'Такой логин уже занят' : /invalid login/i.test(res.error.message) ? 'Неверный email или пароль' : res.error.message;
    else if (up && !res.data.session) err.textContent = 'Проверьте почту и подтвердите адрес, потом войдите';
  };
}
function stop() {
  groupsStop();
  callsStop();
  botsStop();
  clearInterval(pinger);
  if (channel) db.removeChannel(channel);
  if (reactChannel) db.removeChannel(reactChannel);
  stopRecord(false); player.pause(); playing = null; reacts = []; links = {};
  channel = null; S = {tab: 'chats', msgs: [], people: {}, peer: null, q: '', found: [], reply: null, edit: null, sel: null};
  gifts = {}; stars = null; closeModal();
  auth();
}

/* ---------- data ---------- */
async function start() {
  root.innerHTML = `<div class="app"><aside class="side"><div class="view"></div><nav class="nav"></nav></aside><section class="chat"></section></div>`;
  channel = db.channel('msgs-' + me.id)
    .on('postgres_changes', {event: '*', schema: 'public', table: 'messages'}, onChange)
    .subscribe(status => { if (status === 'SUBSCRIBED') load(); });
  reactChannel = db.channel('reacts-' + me.id).on('postgres_changes', {event: '*', schema: 'public', table: 'reactions'}, () => loadReactions()).subscribe();
  view(); chat(); groupsStart(); callsStart(); botsLoad(); await load(); view(); await wallet_refresh();
  presence();
}
async function people(ids) {
  const need = [...new Set(ids)].filter(id => !S.people[id]);
  if (!need.length) return;
  const {data} = await db.from('profiles').select('*').in('id', need);
  (data || []).forEach(p => S.people[p.id] = p);
  await loadGifts((data || []).map(p => ({gift_id: p.worn})));
}
const peerOf = m => m.sender === me.id ? m.recipient : m.sender;
async function load() {
  const {data, error} = await db.from('messages').select('*').order('id', {ascending: false}).limit(1000);
  if (error) return fail(error);
  const h = await db.from('hidden').select('message_id').eq('user_id', me.id);
  hidden = new Set((h.data || []).map(x => x.message_id));
  S.msgs = data.reverse().filter(m => !hidden.has(m.id));
  await people([me.id, ...S.msgs.map(peerOf)]);
  gifts = {};
  await loadGifts([...S.msgs, ...Object.values(S.people).map(p => ({gift_id: p.worn}))]);
  await loadMedia(S.msgs);
  list(); feed();
  await loadReactions();
}
async function onChange(p) {
  if (!me) return;
  if (p.eventType !== 'DELETE' && hidden.has(p.new.id)) return;
  if (p.eventType === 'DELETE') S.msgs = S.msgs.filter(m => m.id !== p.old.id);
  else {
    await people([peerOf(p.new)]);
    await loadGifts([p.new]);
    await loadMedia([p.new]);
    upsert(p.new);
    if (p.eventType === 'INSERT') announce(p.new);
  }
  list(); feed();
}
function upsert(row) {
  const i = S.msgs.findIndex(m => m.id === row.id);
  i < 0 ? S.msgs.push(row) : S.msgs[i] = row;
  S.msgs.sort((a, b) => a.id - b.id);
}
let searchNo = 0;
async function search(q) {
  S.q = q.trim().replace(/^@/, '').toLowerCase().replace(/[^a-z0-9_]/g, '');
  const n = ++searchNo;
  if (!S.q) { S.found = []; return list(); }
  const {data} = await db.from('profiles').select('*').ilike('username', S.q.replace(/_/g, '\\_') + '%').neq('id', me.id).limit(20);
  if (n !== searchNo) return;
  S.found = data || []; S.found.forEach(p => S.people[p.id] = p); list();
}
const fail = e => toast(/my_wallet|send_gift|topup|gift_types|schema cache/i.test(e.message) ? 'Сначала выполните stage2.sql в Supabase' : e.message);
function toast(text) {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.append(el); }
  el.textContent = text; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 3500);
}

/* ---------- photos, voice, reactions ---------- */
let reacts = [], links = {}, rec = null, player = new Audio(), playing = null;
const EMOJI = ['🤣','❤️','👍','👎','🔥','🥰','👏','😂','😮','🎉'];
let hidden = new Set();
const needSql = e => /media_type_check|blocks|status|mime|maximum allowed size|exceeded/.test(e.message) ? 'Сначала выполните stage9.sql в Supabase' : /forward_message|pin_message|hidden|emoji_check/.test(e.message) ? 'Сначала выполните stage8.sql в Supabase' : /bucket|reactions|media|schema cache|does not exist|premium/i.test(e.message) ? 'Сначала выполните stage6.sql в Supabase' : e.message;
async function loadMedia(rows) {
  const need = rows.filter(m => m.media && !(links[m.media]?.at > Date.now() - 3000000)).map(m => m.media);
  if (!need.length) return;
  const {data} = await db.storage.from('media').createSignedUrls(need, 3600);
  (data || []).forEach(x => { if (x.signedUrl) links[x.path] = {url: x.signedUrl, at: Date.now()}; });
}
async function loadReactions() {
  const ids = S.msgs.slice(-300).map(m => m.id);
  if (!ids.length) return;
  const {data, error} = await db.from('reactions').select('*').in('message_id', ids);
  if (!error) { reacts = data; feed(); }
}
async function react(mid, emoji) {
  const mine = reacts.find(r => r.message_id === mid && r.user_id === me.id);
  const res = mine?.emoji === emoji
    ? await db.from('reactions').delete().eq('message_id', mid).eq('user_id', me.id)
    : mine ? await db.from('reactions').update({emoji}).eq('message_id', mid).eq('user_id', me.id)
    : await db.from('reactions').insert({message_id: mid, emoji});
  if (res.error) return toast(needSql(res.error));
  loadReactions();
}
const chips = m => {
  const mine = reacts.find(r => r.message_id === m.id && r.user_id === me.id)?.emoji;
  const list = EMOJI.map(e => [e, reacts.filter(r => r.message_id === m.id && r.emoji === e).length]).filter(x => x[1]);
  return list.length ? `<span class="reacts">${list.map(([e, n]) => `<span class="react ${mine === e ? 'mine' : ''}" data-react="${e}">${e} ${n}</span>`).join('')}</span>` : '';
};
const clock = n => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
function content(m) {
  if (m.media_type === 'image') return `<img class="photo" src="${esc(links[m.media]?.url || '')}" alt="Фото">`;
  if (m.media_type === 'voice') return `<span class="voice"><span class="play" data-play="${esc(m.media)}">${playing === m.media ? '❚❚' : '▶'}</span><span class="bars">${'<i></i>'.repeat(22)}</span><span class="mut">${clock(m.duration || 0)}</span></span>`;
  if (m.media_type === 'video') return `<video class="photo" controls playsinline preload="metadata" src="${esc(links[m.media]?.url || '')}"></video>`;
  if (m.media_type === 'file') return `<a class="file" target="_blank" rel="noopener" href="${links[m.media] ? esc(links[m.media].url + '&download=' + encodeURIComponent(m.body)) : ''}"><span>📄</span><b class="cut">${esc(m.body)}</b></a>`;
  const st = stickerKey(m); if (st && STICKERS[st]) return sticker(st);
  return `<span>${esc(m.body)}</span>`;
}
player.onended = () => { playing = null; feed(); };
function togglePlay(path) {
  if (playing === path) { player.pause(); playing = null; return feed(); }
  if (!links[path]) return toast('Запись недоступна');
  player.src = links[path].url; playing = path; feed();
  player.play().catch(() => { playing = null; feed(); toast('Не удалось воспроизвести'); });
}
function viewPhoto(url) { const el = modal('Фото', `<img class="full" src="${esc(url)}" alt="Фото">`); el.classList.add('dark'); }
async function sendMedia(peer, blob, type, ext, duration, name) {
  if (String(peer).startsWith('g')) return groupUpload(+String(peer).slice(1), blob, type, ext, duration, name);
  const path = `${me.id}/${peer}/${Date.now()}.${ext}`;
  toast('Отправка…');
  const up = await db.storage.from('media').upload(path, blob, {contentType: blob.type.split(';')[0] || 'application/octet-stream'});
  if (up.error) return toast(needSql(up.error));
  const {data, error} = await db.from('messages').insert({recipient: peer, body: {image: '📷 Фото', voice: '🎤 Голосовое сообщение', video: '🎬 Видео', circle: '⏺ Видеосообщение', sticker: 'Стикер'}[type] || name.slice(0, 200), media: path, media_type: type, duration}).select().single();
  if (error) { db.storage.from('media').remove([path]); return toast(needSql(error)); }
  await loadMedia([data]); upsert(data); document.getElementById('toast').hidden = true; feed(true); list();
}
function pickFile(file) {
  if (file.type.startsWith('image/') && file.type !== 'image/gif') return pickPhoto(file);
  if (file.size > 20 * 1024 * 1024) return toast('Файл больше 20 МБ');
  const ext = (file.name.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || 'bin';
  sendMedia(S.peer || 'g' + S.group, file, file.type.startsWith('video/') ? 'video' : 'file', ext, null, file.name);
}
function pickPhoto(file) {
  const peer = S.peer || 'g' + S.group, img = new Image();
  img.onload = () => {
    const k = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(img.src); c.toBlob(b => sendMedia(peer, b, 'image', 'jpg'), 'image/jpeg', .8);
  };
  img.onerror = () => toast('Не удалось открыть фото');
  img.src = URL.createObjectURL(file);
}
async function record() {
  if (rec) return;
  const r = rec = {peer: S.peer || 'g' + S.group, chunks: []};
  try { r.stream = await navigator.mediaDevices.getUserMedia({audio: true}); }
  catch (e) { rec = null; return toast('Нет доступа к микрофону. Разрешите его в настройках сайта.'); }
  if (rec !== r) return r.stream.getTracks().forEach(t => t.stop());
  r.mr = new MediaRecorder(r.stream, {audioBitsPerSecond: 32000});
  r.mr.ondataavailable = e => r.chunks.push(e.data);
  r.mr.start(); r.t0 = Date.now();
  r.timer = setInterval(() => { const n = Math.floor((Date.now() - r.t0) / 1000), el = document.getElementById('rectime'); if (el) el.textContent = clock(n); if (n >= 120) stopRecord(true); }, 250);
  const bar = document.createElement('div'); bar.id = 'recbar';
  bar.innerHTML = '<span class="dot">●</span><b id="rectime">0:00</b><span class="grow mut">Идёт запись</span><button type="button" class="link red">Отмена</button><button type="button" class="btn send">${IC.plane}</button>';
  bar.querySelector('.link').onclick = () => stopRecord(false);
  bar.querySelector('.send').onclick = () => stopRecord(true);
  $('.chat').append(bar);
}
function stopRecord(send) {
  const r = rec; if (!r) return;
  rec = null; clearInterval(r.timer); document.getElementById('recbar')?.remove();
  if (!r.mr) return;
  r.mr.onstop = () => {
    r.stream.getTracks().forEach(t => t.stop());
    if (!send) return;
    const type = r.mr.mimeType.split(';')[0] || 'audio/webm';
    sendMedia(r.peer, new Blob(r.chunks, {type}), 'voice', type.split('/')[1], Math.max(1, Math.round((Date.now() - r.t0) / 1000)));
  };
  r.mr.stop();
}

/* ---------- windows: menu, profile, stars, gifts ---------- */
function closeModal() { document.getElementById('modal')?.remove(); }
function modal(head, html, page = true) {
  closeModal();
  const el = document.createElement('div'); el.id = 'modal'; el.className = page ? 'page' : '';
  el.innerHTML = `<div class="box"><div class="bar"><button class="ib" data-close aria-label="Назад">${I.back}</button><b class="grow">${esc(head)}</b></div><div class="pad">${html}</div></div>`;
  el.onclick = e => { if (e.target === el || e.target.closest('[data-close]')) closeModal(); };
  document.body.append(el); return el;
}
function openChat(id) { closeModal(); S.peer = id; S.reply = S.edit = S.sel = null; chat(); list(); }
function nav() {
  const el = $('.nav'); if (!el) return;
  const n = S.msgs.filter(m => m.recipient === me.id && m.sender !== me.id && !m.read_at).length;
  el.innerHTML = [['chats','chats','Чаты'],['contacts','contacts','Контакты'],['settings','gear','Настройки'],['profile','user','Профиль']].map(([k, i, t]) => `<button class="${S.tab === k ? 'on' : ''}" data-tab="${k}">${I[i]}<span>${t}</span>${k === 'chats' && n ? `<i>${n}</i>` : ''}</button>`).join('');
  el.querySelectorAll('button').forEach(b => b.onclick = () => { S.tab = b.dataset.tab; S.q = ''; S.found = []; view(); });
}
function view() {
  const el = $('.view'); if (!el) return;
  nav();
  const p = S.people[me.id];
  if (S.tab === 'chats' || S.tab === 'contacts') {
    const chats = S.tab === 'chats';
    el.innerHTML = `<header class="top"><h1>${chats ? 'Vigram' : 'Контакты'}</h1></header>
      <input id="search" placeholder="${chats ? 'Поиск чатов' : 'Найти по логину'}" autocapitalize="off">
      ${chats ? '<div class="chips"><span>Все чаты</span></div>' : ''}<div class="list"></div>`;
    $('#search').oninput = e => search(e.target.value);
    return list();
  }
  if (!p) { el.innerHTML = '<p class="mut center-text">Загрузка…</p>'; return; }
  const head = hero(p);
  if (S.tab === 'settings') el.innerHTML = `<div class="scroll">${head}
    <div class="group">${row('account', '#2f8fe0', 'user', 'Аккаунт', 'Фото, имя, «О себе»')}${row('look', '#f29a1f', 'brush', 'Настройки чатов', 'Тема, углы сообщений')}${row('saved', '#3a9be8', 'save', 'Избранное', 'Ваши заметки')}</div>
    <div class="group">${row('privacy', '#3fb950', 'lock', 'Конфиденциальность', 'Смена пароля')}${row('notify', '#e5484d', 'bell', 'Уведомления', 'Звук и оповещения')}${row('datamem', '#4a7dff', 'data', 'Данные и память', 'Настройки на этом устройстве')}${row('devices', '#2bb5c9', 'device', 'Устройства', 'Завершить другие сеансы')}${row('energy', '#e8602c', 'bolt', 'Энергосбережение', 'Анимации')}</div>
    <div class="group">${sqRow('', '#8a6cf0', 'star', 'Vigram Premium').replace('data-k=""', 'data-act="premium"')}${sqRow('', '#f0a020', 'star', 'Звёзды Vigram').replace('data-k=""', 'data-act="stars"')}${sqRow('', '#2f8fe0', 'gift', 'Маркетплейс подарков', 'NEW').replace('data-k=""', 'data-act="market"')}${sqRow('', '#f07a2a', 'gift', 'Отправить подарок').replace('data-k=""', 'data-act="gift"')}</div>
    <div class="group"><div class="cap">Помощь</div>${[['ask', '#f0a020', 'chats', 'Задать вопрос'], ['help', '#2f8fe0', 'help', 'Вопросы о Vigram'], ['features', '#8b63d9', 'bolt', 'Возможности Vigram'], ['policy', '#3fb950', 'lock', 'Политика конфиденциальности']].map(([a, c, ic, n]) => sqRow('', c, ic, n).replace('data-k=""', `data-act="${a}"`)).join('')}</div>
    ${S.admin ? `<div class="group">${row('admin', '#d4a017', 'lock', 'Панель владельца', 'Пользователи и жалобы')}</div>` : ''}
    <div class="group">${row('out', '#e5484d', 'out', 'Выйти', 'Из этого аккаунта')}</div><div class="center-text mut">Vigram для Android · версия 2.3</div></div>`;
  else {
    el.innerHTML = `<div class="scroll">${head}
      <div class="trio"><button data-act="account">${I.user}<span>Выбрать фото</span></button><button data-act="account">${I.brush || I.look || I.gear}<span>Изменить</span></button><button data-act="settings">${I.gear}<span>Настройки</span></button></div>
      <div class="group pad">${about(p)}</div>
      <div class="chips"><span>Подарки</span></div><div id="mine"><p class="mut center-text">Загрузка…</p></div></div>`;
    showGifts(me.id, $('#mine'));
  }
  el.querySelectorAll('[data-act]').forEach(b => b.onclick = () => act(b.dataset.act));
}
function act(a) {
  if (a === 'profile') { S.tab = 'profile'; view(); }
  if (a === 'settings') { S.tab = 'settings'; view(); }
  if (a === 'stars') starsWindow();
  if (a === 'gift') choosePeer();
  if (a === 'look') lookWindow();
  if (a === 'admin') adminWindow();
  ({account: accountWindow, privacy: privacyWindow, notify: notifyWindow, datamem: dataWindow, devices: devicesWindow, energy: energyWindow, help: helpWindow})[a]?.();
  if (a === 'saved') openChat(me.id);
  if (a === 'out') db.auth.signOut();
}
const contactIds = () => [...new Set(S.msgs.map(peerOf))].filter(id => id !== me.id && S.people[id]).sort((a, b) => S.people[a].name.localeCompare(S.people[b].name, 'ru'));
const person = (id, sub) => `<button class="item" data-id="${esc(id)}">${avatar(S.people[id])}<span class="grow"><div class="cut"><b>${esc(S.people[id].name)}</b></div><div class="mut cut">${esc(sub)}</div></span></button>`;
const about = p => [[p.status, 'Статус'], [p.bio, 'О себе'], ['@' + p.username, 'Имя пользователя'], [p.birthday && new Date(p.birthday + 'T12:00').toLocaleDateString('ru-RU', {day: 'numeric', month: 'long', year: 'numeric'}), 'День рождения']]
  .filter(x => x[0]).map(([v, k]) => `<div class="line"><div>${esc(v)}</div><div class="mut">${k}</div></div>`).join('');
const toggle = (id, text, on) => `<label class="set"><span class="grow">${text}</span><input type="checkbox" id="${id}" ${on ? 'checked' : ''}></label>`;
function shrink(file) {
  return new Promise((ok, no) => {
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height), c = document.createElement('canvas');
      c.width = c.height = 200;
      c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 200, 200);
      URL.revokeObjectURL(img.src); ok(c.toDataURL('image/jpeg', .7));
    };
    img.onerror = () => no(new Error('Не удалось открыть фото'));
    img.src = URL.createObjectURL(file);
  });
}
function accountWindow() {
  const p = S.people[me.id]; if (!p) return;
  let pic = p.avatar || null;
  const el = modal('Аккаунт', `<div class="center-text" id="pic">${avatar(p, true)}</div><label class="btn center-text pick">Выбрать фото<input type="file" accept="image/*" hidden></label>
    <div class="cap">Имя</div><input id="fname" maxlength="50" value="${esc(p.name)}">
    <div class="cap">Статус</div><input id="fstatus" maxlength="60" value="${esc(p.status || '')}" placeholder="Например: 🚗 За рулём">
    <div class="cap">О себе</div><input id="fbio" maxlength="70" value="${esc(p.bio || '')}" placeholder="Пара слов о себе">
    <div class="cap">День рождения</div><input id="fbirth" type="date" value="${esc(p.birthday || '')}">
    <div class="mut">Эти данные видят все зарегистрированные пользователи.</div><button class="btn" id="save">Сохранить</button>`);
  profileExtras(el);
  el.querySelector('input[type=file]').onchange = async e => {
    if (!e.target.files[0]) return;
    try { pic = await shrink(e.target.files[0]); el.querySelector('#pic').innerHTML = avatar({...p, avatar: pic}, true); } catch (x) { fail(x); }
  };
  el.querySelector('#save').onclick = async () => {
    const v = id => el.querySelector(id).value.trim();
    if (!v('#fname')) return toast('Введите имя');
    const {data, error} = await db.from('profiles').update({name: v('#fname'), bio: v('#fbio') || null, birthday: v('#fbirth') || null, avatar: pic}).eq('id', me.id).select().single();
    if (error) return toast(/column|schema|permission/i.test(error.message) ? 'Сначала выполните stage3.sql в Supabase' : error.message);
    const st = await db.from('profiles').update({status: v('#fstatus') || null}).eq('id', me.id).select().single();
    if (st.error && v('#fstatus')) toast('Для статуса выполните stage9.sql'); else toast('Сохранено');
    S.people[me.id] = st.data || data; closeModal(); view();
  };
}
function privacyWindow() {
  const el = modal('Конфиденциальность', `<div class="cap">Новый пароль</div><input id="p1" type="password" minlength="8" autocomplete="new-password" placeholder="От 8 символов">
    <input id="p2" type="password" autocomplete="new-password" placeholder="Повторите пароль"><button class="btn" id="save">Сменить пароль</button>
    <label class="row"><span class="grow">Показывать время последнего входа<div class="mut">Если выключить, вы тоже не увидите время других</div></span><input type="checkbox" id="seen" ${S.people[me.id].show_seen === false ? '' : 'checked'}></label>
    <div class="mut">Вашу переписку видите только вы и собеседник. Владелец видит ваш логин, время входа, тип устройства, число сообщений и подарков, а также сообщения, на которые подана жалоба. У него есть доступ к базе сервера: это не секретные чаты со сквозным шифрованием.</div>`);
  el.querySelector('#seen').onchange = async e => {
    const {error} = await db.from('profiles').update({show_seen: e.target.checked}).eq('id', me.id);
    if (error) { e.target.checked = !e.target.checked; return toast(/show_seen|schema cache/.test(error.message) ? 'Сначала выполните stage7.sql' : error.message); }
    S.people[me.id].show_seen = e.target.checked;
  };
  el.querySelector('#save').onclick = async () => {
    const a = el.querySelector('#p1').value, b = el.querySelector('#p2').value;
    if (a.length < 8) return toast('Пароль короче 8 символов');
    if (a !== b) return toast('Пароли не совпадают');
    const {error} = await db.auth.updateUser({password: a});
    if (error) return fail(error);
    closeModal(); toast('Пароль изменён');
  };
}
function notifyWindow() {
  const el = modal('Уведомления', `<div class="group">${toggle('snd', 'Звук нового сообщения', flag('sound'))}${toggle('sys', 'Всплывающие уведомления', flag('notify'))}</div><div class="mut">Работают, пока Vigram открыт или свёрнут. Если приложение закрыто, уведомления не придут.</div>`);
  el.querySelector('#snd').onchange = e => { store('vigram.sound', e.target.checked ? '1' : '0'); if (e.target.checked) beep(); };
  el.querySelector('#sys').onchange = async e => {
    if (e.target.checked && (!window.Notification || await Notification.requestPermission() !== 'granted')) { e.target.checked = false; toast('Браузер не разрешил уведомления'); }
    store('vigram.notify', e.target.checked ? '1' : '0');
  };
}
let audio;
function beep() {
  try {
    audio ||= new AudioContext(); audio.resume();
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = 880; g.gain.setValueAtTime(.12, audio.currentTime); g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .25);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + .25);
  } catch (e) {}
}
function announce(m) {
  if (m.recipient !== me.id || m.sender === me.id || (!document.hidden && S.peer === m.sender)) return;
  if (chatSet('mute').has(m.sender)) return;
  if (flag('sound')) beep();
  if (flag('notify') && window.Notification?.permission === 'granted')
    navigator.serviceWorker?.ready.then(r => r.showNotification(S.people[m.sender]?.name || 'Vigram', {body: m.body.slice(0, 120), icon: 'icon-192.png', tag: m.sender}));
}
function dataWindow() {
  const el = modal('Данные и память', `<div class="group pad">Сообщения и подарки хранятся на сервере. На этом устройстве сохраняются только вход и настройки.</div><button class="btn" id="reset">Сбросить настройки вида, архив и закрепы</button>`);
  el.querySelector('#reset').onclick = () => { try { Object.keys(localStorage).filter(k => k.startsWith('vigram.')).forEach(k => localStorage.removeItem(k)); } catch (e) {} location.reload(); };
}
function devicesWindow() {
  const el = modal('Устройства', `<div class="group pad">Если вы входили в аккаунт на чужом телефоне или компьютере, завершите остальные сеансы. Это устройство останется в аккаунте.</div><button class="btn" id="kill">Завершить все другие сеансы</button><div class="mut">Выход на других устройствах может занять до часа.</div>`);
  el.querySelector('#kill').onclick = async () => {
    const {error} = await db.auth.signOut({scope: 'others'});
    if (error) return fail(error);
    closeModal(); toast('Другие сеансы завершены');
  };
}
function energyWindow() {
  const el = modal('Энергосбережение', `<div class="group">${toggle('calm', 'Отключить анимации', flag('calm'))}</div>`);
  el.querySelector('#calm').onchange = e => { store('vigram.calm', e.target.checked ? '1' : '0'); document.documentElement.classList.toggle('calm', e.target.checked); };
}
function helpWindow() {
  modal('Вопросы о Vigram', [['Как найти друга?', 'Вкладка «Контакты» или поиск в чатах: введите его логин.'], ['Как изменить или удалить сообщение?', 'Нажмите на своё сообщение.'], ['Как закрепить чат или убрать в архив?', 'Долгое нажатие на чат в списке.'], ['Что такое Звёзды?', 'Игровая валюта для подарков, настоящие деньги не нужны.']]
    .map(([q, a]) => `<div class="group pad"><b>${q}</b><div class="mut">${a}</div></div>`).join(''));
}
function chatMenu(id) {
  const el = modal(title(S.people[id]), `<div class="group"><button class="set" data-k="pin">${chatSet('pin').has(id) ? 'Открепить' : 'Закрепить'}</button><button class="set" data-k="arch">${chatSet('arch').has(id) ? 'Вернуть из архива' : 'В архив'}</button></div>`);
  el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { toggleSet(b.dataset.k, id); closeModal(); list(); });
}
function deviceName() {
  const u = navigator.userAgent;
  const os = /Android/.test(u) ? 'Android' : /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : /Linux/.test(u) ? 'Linux' : 'Другое';
  const br = /EdgA?\//.test(u) ? 'Edge' : /OPR\//.test(u) ? 'Opera' : /YaBrowser/.test(u) ? 'Яндекс' : /Firefox/.test(u) ? 'Firefox' : /Chrome/.test(u) ? 'Chrome' : 'Safari';
  return `${os} · ${br}${matchMedia('(display-mode: standalone)').matches ? ' · приложение' : ''}`;
}
let pinger = null;
async function presence() {
  clearInterval(pinger);
  const ping = async () => { if (me && !document.hidden) await db.rpc('ping', {dev: deviceName()}); };
  pinger = setInterval(ping, 60000); await ping();
  const {data} = await db.rpc('is_admin'); S.admin = data === true; if (S.tab === 'settings') view();
}
const when = t => t ? `${day(t)}, ${hm(t)}` : '—';
async function adminWindow(tab = 'users') {
  const {data, error} = await db.rpc(tab === 'users' ? 'admin_users' : 'admin_reports');
  if (error) return fail(error);
  const online = u => u.last_seen && Date.now() - new Date(u.last_seen) < 150000;
  const body = tab === 'users'
    ? `<div class="grid2"><div class="group pad center-text"><div class="big">${data.length}</div><div class="mut">пользователей</div></div><div class="group pad center-text"><div class="big">${data.filter(online).length}</div><div class="mut">сейчас в сети</div></div></div>
      ${data.map(u => `<div class="group pad"><div class="row"><b class="grow cut">${esc(u.name)} <span class="mut">@${esc(u.username)}</span></b>${online(u) ? '<span class="plus">в сети</span>' : ''}</div>
        <div class="mut">Регистрация: ${when(u.joined)}<br>Был(а): ${when(u.last_seen)}<br>Устройство: ${esc(u.device || '—')}<br>Сообщений: ${u.sent} · Подарков: ${u.gifts}</div>
        <div class="chips"><button data-staff="${u.id}" data-on="1">Выдать значок админа</button><button data-staff="${u.id}" data-on="">Убрать</button></div><div class="chips">${[[7,'7 дней'],[30,'30 дней'],[365,'Год'],[0,'Снять']].map(([d, t]) => `<button data-prem="${u.id}" data-days="${d}">${d ? '★ ' : ''}${t}</button>`).join('')}</div>
        ${u.id === me.id ? '' : `<button class="link ${u.banned ? '' : 'red'}" data-ban="${u.id}" data-state="${u.banned ? '' : '1'}">${u.banned ? 'Разблокировать' : 'Заблокировать'}</button>`}</div>`).join('')}`
    : data.map(r => `<div class="group pad"><div class="mut">@${esc(r.reporter)} жалуется на @${esc(r.author)} · ${when(r.created_at)}</div><div>${esc(r.body)}</div></div>`).join('') || '<p class="mut center-text">Жалоб нет</p>';
  const el = modal('Панель владельца', `<div class="chips">${[['users','Пользователи'],['reports','Жалобы']].map(([k, t]) => `<button class="${tab === k ? 'on' : ''}" data-t="${k}">${t}</button>`).join('')}</div>${body}`);
  el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => adminWindow(b.dataset.t));
  el.querySelectorAll('[data-staff]').forEach(b => b.onclick = async () => {
    const {error} = await db.rpc('set_staff', {who: b.dataset.staff, make: !!b.dataset.on});
    if (error) return toast(/set_staff|schema cache/.test(error.message) ? 'Сначала выполните stage15.sql' : error.message);
    delete S.people[b.dataset.staff]; await people([b.dataset.staff]); view(); toast('Готово');
  });
  el.querySelectorAll('[data-prem]').forEach(b => b.onclick = async () => {
    const {error} = await db.rpc('admin_premium', {who: b.dataset.prem, days: +b.dataset.days});
    if (error) return toast(needSql(error));
    delete S.people[b.dataset.prem]; await people([b.dataset.prem]); view(); toast('Готово');
  });
  el.querySelectorAll('[data-ban]').forEach(b => b.onclick = async () => {
    const {error} = await db.rpc('admin_ban', {who: b.dataset.ban, state: !!b.dataset.state});
    if (error) return fail(error);
    adminWindow();
  });
}
function paintBar() { const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = getComputedStyle(document.body).backgroundColor; }
paintBar();
new MutationObserver(paintBar).observe(document.documentElement, {attributes: true, attributeFilter: ['data-skin']});
function choosePeer() {
  if (!S.people[me.id]) return;
  const el = modal('Отправить подарок', `<div class="group"><div class="cap">Это Вы</div>${person(me.id, 'купить подарок себе')}</div>
    <div class="group"><div class="cap">Контакты</div>${contactIds().map(id => person(id, '@' + S.people[id].username)).join('') || '<p class="mut center-text">Сначала напишите кому-нибудь</p>'}</div>`);
  el.querySelectorAll('[data-id]').forEach(b => b.onclick = () => shop(b.dataset.id));
}
function lookWindow() {
  const r = store('vigram.radius') || 17;
  const el = modal('Настройки чатов', `<div class="preview"><div class="msg end">Знаешь, который час?</div><div class="msg out end">В Токио утро 😎</div></div>
    <div class="group pad"><div class="cap">Цветовая тема</div><div class="grid3">${[['dark','Чёрная','#000','#7b57c9'],['night','Ночная','#17212b','#2b5278'],['light','Светлая','#c3d6a6','#eeffde'],['blue','Океан','#0b1b2e','#2668c5'],['rose','Розовая','#f6d5e0','#ffc2d4'],['forest','Лесная','#0f1f17','#2f7d54']].map(([k, n, a, b]) => `<button class="theme" data-skin="${k}" style="background:${a}"><i style="background:${b}"></i>${n}</button>`).join('')}</div></div>
    <div class="group pad"><div class="cap">Углы блоков с сообщениями: <b id="rv">${r}</b></div><input type="range" id="radius" min="4" max="20" value="${r}"></div>`);
  el.querySelectorAll('[data-skin]').forEach(b => b.onclick = () => { document.documentElement.dataset.skin = b.dataset.skin; store('vigram.look', b.dataset.skin); });
  el.querySelector('#radius').oninput = e => { document.documentElement.style.setProperty('--r', e.target.value + 'px'); store('vigram.radius', e.target.value); el.querySelector('#rv').textContent = e.target.value; };
}
async function wallet_refresh() {
  const {data, error} = await db.rpc('my_wallet');
  if (error) return fail(error);
  stars = data;
}
async function starsWindow() {
  await wallet_refresh(); if (stars === null) return;
  const {data} = await db.from('tx').select('*').order('id', {ascending: false}).limit(30);
  const tab = starsWindow.tab || 'all';
  const rows = (data || []).filter(t => tab === 'all' || (tab === 'in') === (t.amount > 0));
  const el = modal('Звёзды Vigram', `<div class="bigstar"><i class="st"></i></div><h2 class="center-text">Звёзды Vigram</h2><div class="mut center-text">Игровая валюта для подарков. Настоящие деньги не списываются.</div>
    <div class="group pad center-text"><div class="big">⭐ ${stars}</div><div class="mut">Ваш баланс</div><div class="cap">Пополнить</div><div class="grid2">${[100,500,2500,10000].map(n => `<button class="btn" data-n="${n}">+ ${n} ⭐</button>`).join('')}</div></div>
    <div class="chips">${[['all','Все операции'],['in','Зачисления'],['outg','Списания']].map(([k, t]) => `<button class="${tab === k ? 'on' : ''}" data-f="${k}">${t}</button>`).join('')}</div>
    <div class="group pad">${rows.map(t => `<div class="row line"><span class="grow">${esc(t.title)}<div class="mut">${day(t.created_at)}, ${hm(t.created_at)}</div></span><b class="${t.amount > 0 ? 'plus' : 'minus'}">${t.amount > 0 ? '+' : ''}${t.amount} ⭐</b></div>`).join('') || '<div class="mut center-text">Пока пусто</div>'}</div>`);
  el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { starsWindow.tab = b.dataset.f; starsWindow(); });
  el.querySelectorAll('[data-n]').forEach(b => b.onclick = async () => {
    b.disabled = true;
    const {error} = await db.rpc('topup', {pack: +b.dataset.n});
    if (error) return fail(error);
    salute(); starsWindow();
  });
}
function salute() {
  for (let i = 0; i < 50; i++) {
    const s = document.createElement('i'); s.className = 'spark'; s.textContent = '★';
    s.style.cssText = `left:${Math.random() * 100}%;animation-delay:${Math.random() * .4}s;font-size:${12 + Math.random() * 18}px`;
    document.body.append(s); setTimeout(() => s.remove(), 2200);
  }
}
async function loadGifts(rows) {
  const need = rows.map(m => m.gift_id).filter(id => id && !gifts[id]);
  if (!need.length) return;
  const {data} = await db.from('gifts').select('*').in('id', need);
  (data || []).forEach(g => gifts[g.id] = g);
}
async function showGifts(id, box) {
  const {data, error} = await db.from('gifts').select('*').eq('owner', id).order('id', {ascending: false});
  if (error) { box.innerHTML = '<p class="mut center-text">Раздел заработает после stage2.sql</p>'; return; }
  data.forEach(g => gifts[g.id] = g);
  box.innerHTML = data.length ? `<div class="grid3">${data.map(g => `<button class="cell" data-g="${g.id}">${art(g)}</button>`).join('')}</div>` : '<p class="mut center-text">Подарков пока нет</p>';
  box.querySelectorAll('[data-g]').forEach(b => b.onclick = () => giftView(+b.dataset.g));
}
async function giftView(id, msgId) {
  const {data} = await db.from('gifts').select('*').in('id', [id]);
  const g = data?.[0]; if (!g) return toast('Этого подарка больше нет');
  gifts[g.id] = g;
  const t = await db.from('gift_types').select('*');
  const type = (t.data || []).find(x => x.type === g.type); if (!type) return;
  await people([g.owner, g.sender].filter(Boolean));
  const mine = g.owner === me.id, name = i => i === me.id ? 'Вы' : S.people[i]?.name || '—', wearing = S.people[me.id]?.worn === g.id;
  const rows = [['Владелец', name(g.owner)], ['От кого', name(g.sender)], ['Дата', day(g.created_at)], ['Ценность', '⭐ ' + type.price], ['Тираж', `${type.sold} из ${type.supply}`]]
    .concat(g.num ? [['Номер', '#' + g.num], ['Редкость', RAR[g.rarity]], ['Фон', g.backdrop], ['Узор', g.symbol]] : []);
  const value = Math.floor((type.price + (g.num ? 100 : 0)) * .8);
  const el = modal(CAT[g.type].n, `<div class="stage">${art(g)}</div><div class="group pad">${rows.map(([k, v]) => `<div class="row line"><span class="mut grow">${k}</span><b>${esc(v)}</b></div>`).join('')}</div>
    ${mine ? `${g.num ? `<button class="btn" data-a="wear">${wearing ? 'Снять из профиля' : 'Надеть в профиль'}</button>` : '<button class="btn gold" data-a="mint">✨ Улучшить до NFT за 100 ⭐</button>'}
    <button class="btn soft" data-a="give">Передарить</button><button class="btn soft" data-a="sell">Продать за ${value} ⭐</button>` : ''}
    ${msgId && !mine && S.msgs.find(m => m.id === msgId)?.sender !== me.id ? '<button class="link" data-a="report">Пожаловаться</button>' : ''}`);
  const run = async (fn, args, after) => {
    const {error} = await db.rpc(fn, args);
    if (error) return toast(/schema cache|does not exist/i.test(error.message) ? 'Сначала выполните stage4.sql в Supabase' : error.message);
    await after();
  };
  const refresh = async () => { const r = await db.from('profiles').select('*').in('id', [me.id]); if (r.data?.[0]) S.people[me.id] = r.data[0]; await load(); view(); };
  el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
    const a = b.dataset.a;
    if (a === 'mint') run('mint', {gid: g.id}, async () => { salute(); await refresh(); giftView(g.id); });
    if (a === 'wear') run('wear', {gid: wearing ? null : g.id}, async () => { await refresh(); giftView(g.id); });
    if (a === 'sell' && confirm(`Продать подарок за ${value} ⭐? Вернуть его будет нельзя.`)) run('sell_gift', {gid: g.id}, async () => { closeModal(); delete gifts[g.id]; await refresh(); toast(`+${value} ⭐`); });
    if (a === 'report') run('report', {mid: msgId}, async () => { closeModal(); toast('Жалоба отправлена'); });
    if (a === 'give') {
      const pick = modal('Кому передарить', `<div class="group">${contactIds().map(i => person(i, '@' + S.people[i].username)).join('') || '<p class="mut center-text">Нет контактов</p>'}</div>`);
      pick.querySelectorAll('[data-id]').forEach(x => x.onclick = () => run('transfer_gift', {gid: g.id, peer: x.dataset.id}, async () => { salute(); await refresh(); S.tab = 'chats'; view(); openChat(x.dataset.id); }));
    }
  });
}
async function blockButton(id, b) {
  const {data, error} = await db.from('blocks').select('*').eq('blocker', me.id).eq('blocked', id);
  if (error) return;
  let on = data.length > 0;
  const paint = () => { b.hidden = false; b.textContent = on ? 'Разблокировать' : 'Заблокировать'; };
  paint();
  b.onclick = async () => {
    const r = on ? await db.from('blocks').delete().eq('blocker', me.id).eq('blocked', id) : await db.from('blocks').insert({blocked: id});
    if (r.error) return toast(needSql(r.error));
    on = !on; paint(); toast(on ? 'Пользователь заблокирован' : 'Пользователь разблокирован');
  };
}
async function profile(id) {
  if (id === me.id) { S.tab = 'profile'; S.peer = null; chat(); return view(); }
  delete S.people[id]; await people([id]);
  const p = S.people[id]; if (!p) return;
  const el = modal('Профиль', `${hero(p)}<div class="group pad">${about(p)}</div>
    <button class="btn" data-shop>🎁 Отправить подарок</button><button class="link red" data-block hidden></button><div class="chips"><span>Подарки</span></div><div id="theirs"></div>`);
  blockButton(id, el.querySelector('[data-block]'));
  el.querySelector('[data-shop]').onclick = () => shop(id);
  showGifts(id, el.querySelector('#theirs'));
}
const sparkles = () => { let r = 7; const n = () => (r = r * 16807 % 2147483647) / 2147483647;
  return Array.from({length: 46}, (_, i) => { const side = i % 2 ? 1 : -1, x = 50 + side * (15 + n() * 31), y = 4 + n() * 88;
    return `<i style="left:${x}%;top:${y}%;font-size:${7 + n() * 14}px;color:hsl(${18 + n() * 28} 92% 58%);animation-delay:${-n() * 3}s">${i % 3 ? '✦' : '★'}</i>`; }).join(''); };
async function shop(peer) {
  await wallet_refresh(); if (stars === null) return;
  const {data, error} = await db.from('gift_types').select('*');
  if (error) return fail(error);
  const types = Object.fromEntries(data.map(t => [t.type, t]));
  const mine = shop.tab === 'nft';
  const keys = ['bear','sweetheart','box','rose','cake','bouquet','rocket','cup','ring','diamond','racket','orb','cap','frog','heart','crown'].filter(k => types[k] && CAT[k]);
  let owned = [];
  if (mine) owned = ((await db.from('gifts').select('*').eq('owner', me.id).order('id', {ascending: false})).data || []).filter(g => g.num);
  const who = S.people[peer] || S.people[me.id];
  const el = modal('', `<div class="shop-head"><div class="sparks">${sparkles()}</div>${avatar(who, true)}</div>
    <h2 class="center-text">Купить подарок</h2>
    <p class="center-text lead">${peer === me.id ? 'Подарок себе.' : 'Для: ' + esc(who.name) + '.'} Подарок появится в профиле.</p>
    <p class="center-text lead">Подарок можно превратить в коллекционный и затем подарить другому пользователю.</p>
    <div class="seg">${[['all','Все'],['nft','Коллекционные']].map(([k, t]) => `<button class="${mine === (k === 'nft') ? 'on' : ''}" data-f="${k}">${t}</button>`).join('')}</div>
    <div class="grid3 shop">${mine ? owned.map(g => `<button class="tile offer" data-g="${g.id}">${nftCard(g)}</button>`).join('')
      : keys.map(k => `<button class="tile offer" data-k="${k}">${types[k].supply <= 8000 ? '<em>редкий</em>' : ''}${pic(k)}<span class="price">⭐ ${types[k].price}</span></button>`).join('')}</div>
    ${mine && !owned.length ? '<p class="center-text mut">Пока нет коллекционных подарков. Купите подарок себе и нажмите «Улучшить» в профиле.</p>' : ''}`);
  el.classList.add('store');
  el.querySelector('.bar').insertAdjacentHTML('beforeend', `<span class="balance">⭐ ${stars}</span>`);
  el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { shop.tab = b.dataset.f; shop(peer); });
  el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => giftView(+b.dataset.g));
  el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => confirmGift(peer, b.dataset.k, types[b.dataset.k].price));
}
function confirmGift(peer, kind, price) {
  const el = modal(CAT[kind].n, `<div class="center-text mut">⭐ ${price}</div><div class="gift stage">${pic(kind)}</div><input maxlength="200" placeholder="Подпись к подарку"><button class="btn gold" ${stars < price ? 'disabled' : ''}>${stars < price ? 'Не хватает звёзд' : 'Отправить за ' + price + ' ⭐'}</button>`);
  const btn = el.querySelector('.btn.gold');
  btn.onclick = async () => {
    btn.disabled = true;
    const {error} = await db.rpc('send_gift', {peer, kind, note: el.querySelector('input').value});
    if (error) { btn.disabled = false; return fail(error); }
    closeModal(); salute(); S.peer = peer; S.tab = 'chats'; view(); chat(); await load(); await wallet_refresh();
  };
}

/* ---------- interface ---------- */
function list() {
  nav();
  const el = $('.list'); if (!el) return;
  const last = {}; S.msgs.forEach(m => last[peerOf(m)] = m);
  if (S.tab === 'contacts' && !S.q) {
    el.innerHTML = contactIds().map(id => person(id, '@' + S.people[id].username)).join('') || '<p class="mut center-text">Найдите друга по логину</p>';
    el.querySelectorAll('.item').forEach(b => b.onclick = () => openChat(b.dataset.id));
    return;
  }
  const pins = chatSet('pin'), arch = chatSet('arch');
  const inArch = Object.keys(last).some(id => arch.has(id));
  if (!inArch) S.archive = false;
  const ids = S.q ? S.found.map(p => p.id) : Object.keys(last).filter(id => arch.has(id) === !!S.archive).sort((a, b) => pins.has(b) - pins.has(a) || last[b].id - last[a].id);
  const archRow = !S.q && inArch ? `<button class="item" id="arch"><span class="av c6">▤</span><b>${S.archive ? '← Все чаты' : 'Архив чатов'}</b></button>` : '';
  el.innerHTML = archRow + (ids.map(id => {
    const p = S.people[id]; if (!p) return '';
    const unread = S.msgs.filter(m => m.sender === id && m.recipient === me.id && !m.read_at).length;
    return `<button class="item ${S.peer === id ? 'on' : ''}" data-id="${esc(id)}">${avatar(p)}
      <span class="grow"><div class="row"><b class="cut grow">${esc(title(p))}${badge(p)}</b><span class="mut">${pins.has(id) ? '📌 ' : ''}${!S.q && last[id] ? hm(last[id].created_at) : ''}</span></div><div class="cut mut">${esc(S.q ? '@' + p.username : preview(last[id]?.body))}</div></span>${unread ? `<span class="badge">${unread}</span>` : ''}</button>`;
  }).join('') || `<p class="mut" style="text-align:center;padding:16px">${S.q ? 'Никого не найдено' : 'Чатов пока нет. Найдите друга по логину.'}</p>`);
  groupList(el);
  botList(el);
  if (archRow) $('#arch').onclick = () => { S.archive = !S.archive; list(); };
  el.querySelectorAll('.item[data-id]').forEach(b => b.oncontextmenu = e => { e.preventDefault(); chatMenu(b.dataset.id); });
  el.querySelectorAll('.item[data-id]').forEach(b => b.onclick = () => { S.peer = b.dataset.id; S.reply = S.edit = S.sel = null; chat(); list(); });
}
async function showStatus() {
  const id = S.peer;
  if (!id || id === me?.id || document.hidden) return;
  const {data, error} = await db.rpc('seen', {who: id});
  const el = document.querySelector('.chat .status');
  if (error || !data || !el || S.peer !== id) return;
  const d = new Date(data), on = Date.now() - d < 150000;
  el.textContent = on ? 'в сети' : d.toDateString() === new Date().toDateString() ? `был(а) сегодня в ${hm(data)}` : `был(а) ${day(data)} в ${hm(data)}`;
  el.classList.toggle('online', on);
}
setInterval(() => { if (me) showStatus(); }, 30000);
document.addEventListener('visibilitychange', () => { if (me && !document.hidden) db.rpc('ping', {dev: deviceName()}).then(showStatus); });
const line = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const IC = {
  smile: line('<path d="M12 3a9 9 0 109 9c-5 0-9-4-9-9z"/><path d="M12 3c5 .5 8.500 4 9 9M8.500 10v.500M7.500 14.500c2 2.500 5.500 2.500 7.500.5"/>'),
  clip: line('<path d="M17 7v10a5 5 0 01-10 0V6.500a3.500 3.500 0 017 0V16.500a2 2 0 01-4 0V8"/>').replace('<svg ', '<svg style="transform:rotate(35deg)" '),
  mic: '<svg class="mic" viewBox="0 0 24 24" fill="currentColor"><rect x="8.500" y="2" width="7" height="12.500" rx="3.500"/><path d="M5 11a7 7 0 0014 0M12 18v3.500" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  plane: '<svg class="plane" viewBox="0 0 24 24" fill="currentColor"><path d="M3 4.500q-.3-1.500 1.200-1L21 11q1.500 1 0 2L4.200 20.500q-1.500.5-1.200-1L4.800 14 14 12 4.800 10z"/></svg>'
};
function chat() {
  if (S.bot && (S.peer || S.group)) S.bot = null;
  if (S.bot) return botChat();
  if (S.group && S.peer) S.group = null;
  if (S.group) return groupChat();
  const el = $('.chat'), p = S.people[S.peer];
  $('.app').classList.toggle('open', !!p);
  if (!p) { el.innerHTML = '<div class="center mut">Выберите чат</div>'; return; }
  el.innerHTML = `<div class="bar"><button class="back" aria-label="Назад">←</button><button class="row grow who">${avatar(p)}<span class="grow"><b>${esc(title(p))}${badge(p)}</b><div class="mut status">@${esc(p.username)}</div></span></button><button type="button" class="ib gift-btn" aria-label="Отправить подарок">🎁</button></div>
    <div class="feed"></div><div id="extra"></div><form class="compose"><div class="pill"><button type="button" class="ci smile" aria-label="Смайлики">${IC.smile}</button><textarea rows="1" maxlength="4000" placeholder="Сообщение"></textarea><label class="ci clip" aria-label="Фото, видео или файл">${IC.clip}<input type="file" hidden></label></div><button class="btn send" aria-label="Отправить">${IC.mic}${IC.plane}</button><div class="picker" hidden>${'😀 😂 🤣 😊 😍 😘 😎 🤔 😅 😢 😭 😡 👍 👎 👏 🙏 🤝 💪 🔥 ❤️ 💔 🎉 🎁 ✨ 🎄 ☃️ 🚗 ⚽ 🍕 ☕ 👀 💯'.split(' ').map(e => `<button type="button">${e}</button>`).join('')}</div></form>`;
  $('.back').onclick = () => { S.peer = null; chat(); list(); };
  showStatus();
  $('.who').onclick = () => profile(S.peer);
  $('.gift-btn').onclick = () => shop(S.peer);
  $('form').onsubmit = e => { if (!$('textarea').value.trim()) { e.preventDefault(); return record(); } send(e); };
  stickerPicker($('.picker'));
  callButtons();
  $('.smile').onclick = () => { $('.picker').hidden = !$('.picker').hidden; };
  $('.picker').onclick = e => { if (e.target.tagName !== 'BUTTON') return; const t = $('textarea'); t.setRangeText(e.target.textContent, t.selectionStart, t.selectionEnd, 'end'); };
  $('textarea').onfocus = () => { $('.picker').hidden = true; };
  $('.clip input').onchange = e => { if (e.target.files[0]) pickFile(e.target.files[0]); e.target.value = ''; };
  stopRecord(false);
  $('textarea').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('form').requestSubmit(); } };
  feed(true);
}
const tick = read => `<svg class="tick" viewBox="0 0 22 12" role="img" aria-label="${read ? 'прочитано' : 'отправлено'}"><path d="${read ? 'M1 6.500l4 4L14 1.500M9 9l1.500 1.500L20 1.500' : 'M5 6.500l4 4L18 1.500'}"/></svg>`;
function pinBar(msgs) {
  document.querySelector('.pinbar')?.remove();
  const m = [...msgs].reverse().find(x => x.pinned); if (!m) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'pinbar';
  b.innerHTML = `<b>Закреплённое сообщение</b><span class="cut">${esc(m.body)}</span>`;
  b.onclick = () => document.querySelector(`.feed [data-id="${m.id}"]`)?.scrollIntoView({block: 'center', behavior: 'smooth'});
  $('.feed').before(b);
}
function feed(down) {
  if (S.group) return groupFeed();
  const el = $('.feed'); if (!el || !S.peer) return;
  const stick = down || el.scrollHeight - el.scrollTop - el.clientHeight < 100;
  const msgs = S.msgs.filter(m => peerOf(m) === S.peer);
  let prev = '';
  el.innerHTML = msgs.map((m, i) => {
    const out = m.sender === me.id, q = m.reply_to && msgs.find(x => x.id === m.reply_to), d = day(m.created_at);
    const sep = d !== prev ? `<div class="day">${d}</div>` : ''; prev = d;
    const next = msgs[i + 1], end = !next || next.sender !== m.sender || day(next.created_at) !== d;
    const g = m.gift_id && gifts[m.gift_id], c = g && CAT[g.type];
    if (c) return sep + `<div class="service" data-gift="${g.id}" data-id="${m.id}"><div class="mut">${out ? 'Вы отправили подарок' : esc(S.people[m.sender]?.name || '') + ' дарит вам подарок'}</div>${art(g)}${m.body !== '🎁 Подарок' ? `<p>${esc(m.body)}</p>` : ''}<span class="view-btn">Посмотреть</span><div class="mut">${hm(m.created_at)}${out ? tick(m.read_at) : ''}</div></div>`;
    return sep + `<div role="button" tabindex="0" class="msg ${out ? 'out' : ''} ${end ? 'end' : ''}" data-id="${m.id}">${m.forwarded_from ? `<span class="fwd">Переслано от <b>${esc(m.forwarded_from)}</b></span>` : ''}${q ? `<span class="quote cut">${esc(q.body.slice(0, 80))}</span>` : ''}${content(m)}${chips(m)}<span class="meta">${m.pinned ? '📌 ' : ''}${m.edited_at ? 'изменено ' : ''}${hm(m.created_at)}${out ? tick(m.read_at) : ''}</span>${end ? tail : ''}</div>`;
  }).join('');
  pinBar(msgs);
  el.querySelectorAll('[data-gift]').forEach(b => b.onclick = () => giftView(+b.dataset.gift, +b.dataset.id));
  el.querySelectorAll('.msg').forEach(b => b.onclick = e => {
    if (e.target.closest('video, a.file')) return;
    const chip = e.target.closest('[data-react]'), play = e.target.closest('[data-play]');
    if (chip) return react(+b.dataset.id, chip.dataset.react);
    if (play) return togglePlay(play.dataset.play);
    tapY = e.clientY; S.sel = +b.dataset.id; extra();
  });
  if (stick) el.scrollTop = el.scrollHeight;
  if (!document.hidden && msgs.some(m => m.recipient === me.id && !m.read_at)) db.rpc('mark_read', {peer: S.peer}).then(({error}) => {
    if (error) return;
    msgs.forEach(m => { if (m.recipient === me.id) m.read_at ||= new Date().toISOString(); }); list();
  });
}
let tapY = 0;
const mi = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const MI = {
  reply: mi('<path d="M9 6L4 11l5 5M4 11h10a6 6 0 016 6v1"/>'), copy: mi('<rect x="9" y="8" width="11" height="13" rx="2"/><path d="M5 16V5a2 2 0 012-2h8"/>'),
  forward: mi('<path d="M15 6l5 5-5 5M20 11H10a6 6 0 00-6 6v1"/>'), pin: mi('<path d="M14 3l7 7-3 1-4 4-.500 5-9.500-9.500 5-.500 4-4zM8.500 15.500L3 21"/>'),
  edit: mi('<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>'), del: mi('<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>'),
  report: mi('<path d="M5 21V4h13l-3 4 3 4H5"/>')
};
function extra() {
  const el = $('#extra'), m = S.msgs.find(x => x.id === (S.sel || S.edit || S.reply));
  $('.compose')?.classList.toggle('editing', !!S.edit);
  if (!m) { el.innerHTML = ''; return; }
  const out = m.sender === me.id, item = (a, t, red) => `<button data-a="${a}" class="${red ? 'red' : ''}">${MI[a]}<span>${t}</span></button>`;
  el.innerHTML = S.sel
    ? `<div class="pop"><div class="popbox"><div class="emojis">${EMOJI.map(e => `<button data-e="${e}">${e}</button>`).join('')}</div>
      <div class="plist">${out ? `<div class="seenline">${tick(m.read_at)} ${m.read_at ? 'Прочитано ' + hm(m.read_at) : 'Отправлено'}</div>` : ''}
      ${m.media_type === 'image' ? `<button data-a="open">${MI.copy}<span>Открыть фото</span></button>` : ''}${item('reply', 'Ответить')}${m.media ? '' : item('copy', 'Копировать')}${item('forward', 'Переслать')}${item('pin', m.pinned ? 'Открепить' : 'Закрепить')}${out && !m.media ? item('edit', 'Изменить') : ''}${out ? '' : item('report', 'Пожаловаться')}${item('del', 'Удалить', true)}</div></div></div>`
    : `<div class="ctx">${MI[S.edit ? 'edit' : 'reply']}<div class="grow cut"><b>${S.edit ? 'Редактирование' : 'Ответ'}</b><div class="mut cut">${esc(m.body)}</div></div><button data-a="close" aria-label="Отмена">✕</button></div>`;
  const pop = el.querySelector('.pop');
  if (pop) {
    const box = pop.firstElementChild;
    box.style.top = Math.max(8, Math.min(tapY - 80, innerHeight - box.offsetHeight - 8)) + 'px';
    pop.onclick = e => { if (e.target === pop) { S.sel = null; extra(); } };
  }
  el.querySelectorAll('button').forEach(b => b.onclick = async () => {
    const a = b.dataset.a;
    if (b.dataset.e) { S.sel = null; extra(); return react(m.id, b.dataset.e); }
    if (a === 'close' && S.edit) $('textarea').value = '';
    S.sel = S.edit = S.reply = null;
    if (a === 'reply') S.reply = m.id;
    if (a === 'edit') { S.edit = m.id; $('textarea').value = m.body; }
    extra();
    if (a === 'reply' || a === 'edit') { const t = $('textarea'); t.focus(); t.setSelectionRange(t.value.length, t.value.length); }
    if (a === 'copy') navigator.clipboard?.writeText(m.body).then(() => toast('Скопировано')).catch(() => {});
    if (a === 'open') viewPhoto(links[m.media]?.url || '');
    if (a === 'forward') forwardWindow(m);
    if (a === 'del') deleteWindow(m);
    if (a === 'pin') {
      const {error} = await db.rpc('pin_message', {mid: m.id, state: !m.pinned});
      if (error) return toast(needSql(error));
      upsert({...m, pinned: !m.pinned}); feed();
    }
    if (a === 'report' && confirm('Отправить это сообщение владельцу как жалобу?')) {
      const {error} = await db.rpc('report', {mid: m.id});
      toast(error ? 'Жалобы заработают после stage4.sql' : 'Жалоба отправлена');
    }
  });
}
function deleteWindow(m) {
  const el = modal('Удалить сообщение', `${m.sender === me.id ? '<button class="btn" data-d="all">Удалить у всех</button>' : ''}<button class="btn soft" data-d="me">Удалить только у меня</button>`, false);
  el.querySelectorAll('[data-d]').forEach(b => b.onclick = async () => {
    const all = b.dataset.d === 'all';
    const {error} = all ? await db.from('messages').delete().eq('id', m.id) : await db.from('hidden').insert({message_id: m.id});
    if (error) return toast(needSql(error));
    if (all && m.media) db.storage.from('media').remove([m.media]);
    if (!all) hidden.add(m.id);
    closeModal(); S.msgs = S.msgs.filter(x => x.id !== m.id); feed(); list();
  });
}
function forwardWindow(m) {
  const ids = [me.id, ...contactIds()];
  const el = modal('Переслать', `<div class="group">${ids.map(i => person(i, i === me.id ? 'Избранное' : '@' + S.people[i].username)).join('')}</div>`);
  el.querySelectorAll('[data-id]').forEach(b => b.onclick = async () => {
    const peer = b.dataset.id; let path = null;
    closeModal(); toast('Пересылаем…');
    if (m.media) {
      path = `${me.id}/${peer}/${Date.now()}.${m.media.split('.').pop()}`;
      const c = await db.storage.from('media').copy(m.media, path);
      if (c.error) return toast(needSql(c.error));
    }
    const {data, error} = await db.rpc('forward_message', {mid: m.id, peer, path});
    if (error) return toast(needSql(error));
    await loadMedia([data]); upsert(data); S.tab = 'chats'; view(); openChat(peer); toast('Переслано');
  });
}
let sending = false;
async function send(e) {
  e.preventDefault();
  const box = $('textarea'), body = box.value.trim(), peer = S.peer;
  if (!body || sending) return;
  sending = true;
  const q = S.edit
    ? db.from('messages').update({body}).eq('id', S.edit)
    : db.from('messages').insert({recipient: peer, body, reply_to: S.reply});
  const {data, error} = await q.select().single();
  sending = false;
  if (error) return fail(error);
  upsert(data);
  if (S.peer === peer) { box.value = ''; S.edit = S.reply = S.sel = null; extra(); feed(true); }
  if (S.q) { S.q = ''; const box = $('#search'); if (box) box.value = ''; }
  list();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && me) load(); });

// Нажатие по полю или рядом с ним ставит курсор и открывает клавиатуру
document.addEventListener('click', e => {
  if (e.target.closest('button')) return;
  const field = e.target.closest('input, textarea') || e.target.closest('.compose')?.querySelector('textarea');
  field?.focus();
});

// Наклон NFT-карточки пальцем или мышью
document.addEventListener('pointermove', e => {
  const s = e.target.closest?.('.stage'); if (!s) return;
  const r = s.getBoundingClientRect(), c = s.firstElementChild;
  c.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 24 + 'deg');
  c.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 24 + 'deg');
});
