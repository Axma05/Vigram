/* Единый набор значков Vigram: контур 1.8, скруглённые концы, сетка 24×24 */
const vi = d => `<svg class="ico vi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const V = {
  chats: '<path d="M10 4c4.400 0 8 2.800 8 6.300s-3.600 6.300-8 6.300c-.8 0-1.600-.1-2.3-.3L3.5 18l1.2-3.4C3 13.500 2 12 2 10.300 2 6.800 5.600 4 10 4z"/><path d="M19.500 9.500c1.500 1 2.500 2.500 2.500 4.200 0 1.300-.600 2.500-1.600 3.400l.9 2.900-3.300-1.600c-1.5.4-3.2.3-4.5-.3"/>',
  contacts: '<circle cx="9" cy="8" r="3.800"/><path d="M2.500 19.500c0-3.500 2.900-5.500 6.500-5.500s6.500 2 6.500 5.500"/><path d="M15.500 4.500a3.500 3.500 0 010 6.800M17.500 14.300c2.500.6 4 2.400 4 5.200"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M10.300 3h3.400l.5 2.400 1.600.9 2.3-.8 1.700 3-1.800 1.600v1.800l1.800 1.600-1.700 3-2.300-.8-1.600.9-.5 2.4h-3.4l-.5-2.4-1.600-.9-2.3.8-1.700-3L6 11.900v-1.8L4.2 8.5l1.7-3 2.300.8 1.600-.9z"/>',
  user: '<circle cx="12" cy="12" r="9.500"/><circle cx="12" cy="9.500" r="3.200"/><path d="M5.800 18.700c1.300-2.400 3.500-3.5 6.2-3.5s4.900 1.100 6.2 3.5"/>',
  star: '<path d="M12 3.300l2.600 5.5 5.900.8-4.3 4.2 1.1 5.9-5.3-2.9-5.3 2.9 1.100-5.900-4.3-4.2 5.900-.8z"/>',
  gift: '<rect x="3" y="8" width="18" height="4.500" rx="1.500"/><path d="M5 12.500V19a2 2 0 002 2h10a2 2 0 002-2v-6.500M12 8v13M12 8C10.500 3.500 6 3.500 6.500 6S9 8 12 8c3 0 5 .500 5.500-2S13.500 3.500 12 8"/>',
  bell: '<path d="M6 16v-5.500a6 6 0 0112 0V16l1.700 2.500H4.300zM10 21.500h4"/>',
  mute: '<path d="M8 5.800A6 6 0 0118 10.500V14M6 9.500V16l-1.700 2.500H17M10 21.500h4M3.500 3.500l17 17"/>',
  lock: '<rect x="4.500" y="10.500" width="15" height="10.500" rx="3"/><path d="M8 10.500V8a4 4 0 018 0v2.500M12 14.500v2.500"/>',
  device: '<rect x="3" y="4.500" width="18" height="12" rx="2.500"/><path d="M8.500 20.500h7M12 16.500v4"/>',
  data: '<path d="M11 4a8.500 8.500 0 109 9h-9z"/><path d="M14.500 3.200a7.500 7.500 0 016.300 6.300h-6.3z"/>',
  bolt: '<path d="M13 2.500L4.500 13.500H11l-.500 8L19.500 10H13z"/>',
  brush: '<path d="M14.500 4.500l5 5-8.500 8.500-5-5zM6 13l-2.500 5.500a1.500 1.500 0 002 2L11 18"/>',
  save: '<path d="M6 3.500h12a1 1 0 011 1V21l-7-4.5L5 21V4.500a1 1 0 011-1z"/>',
  help: '<circle cx="12" cy="12" r="9.500"/><path d="M9.300 9.300a2.800 2.800 0 115 1.700c-1 .900-2.3 1.400-2.300 3M12 17.500v.1"/>',
  out: '<path d="M10 4H6a2 2 0 00-2 2v12a2 2 0 002 2h4M15 8l4 4-4 4M19 12H9"/>',
  back: '<path d="M20 12H4.500M11 5.500L4.500 12l6.500 6.500"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', search: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M4.500 12.500l5 5L20 7"/>', dots: '<path d="M12 5h.01M12 12h.01M12 19h.01" stroke-width="3"/>',
  phone: '<path d="M6 3.500h2.500l2 5-2.3 1.600a12 12 0 005.7 5.7l1.6-2.3 5 2V18a2.500 2.500 0 01-2.700 2.500C10.200 20 4 13.800 3.500 6.200A2.500 2.500 0 016 3.500z"/>',
  video: '<rect x="2.500" y="6" width="13" height="12" rx="3.500"/><path d="M15.500 10.500l5-3c.5-.3 1 0 1 .6v7.800c0 .6-.5.9-1 .6l-5-3"/>',
  camera: '<path d="M4 8.500a2 2 0 012-2h1.500L9 4.500h6l1.500 2H18a2 2 0 012 2V17a2.500 2.500 0 01-2.500 2.500h-11A2.500 2.500 0 014 17z"/><circle cx="12" cy="13" r="3.500"/>',
  photo: '<rect x="3" y="4" width="18" height="16" rx="3.500"/><circle cx="8.500" cy="9.500" r="1.600"/><path d="M21 15.500l-5-5L6 20"/>',
  film: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>',
  mic: '<rect x="9" y="2.500" width="6" height="12" rx="3"/><path d="M5.500 11a6.500 6.500 0 0013 0M12 17.500v4"/>',
  file: '<path d="M13.500 3H7.500a2.500 2.500 0 00-2.500 2.500v13A2.500 2.500 0 007.500 21h9a2.500 2.500 0 002.500-2.500V8.500zM13.500 3v3.500a2 2 0 002 2H19M9 13h6M9 16.500h4"/>',
  music: '<path d="M9 18V6l11-2.500v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="15.500" r="2.500"/>',
  play: '<path d="M8 5.500v13l11-6.500z" fill="currentColor"/>', pause: '<path d="M8.500 5.500v13M15.500 5.500v13" stroke-width="3"/>',
  trash: '<path d="M4 6.500h16M9 6.500V5a1.500 1.500 0 011.500-1.500h3A1.500 1.500 0 0115 5v1.500M6 6.500l1 12.500a2 2 0 002 1.800h6a2 2 0 002-1.800l1-12.500M10 11v5.500M14 11v5.500"/>',
  pin: '<path d="M14.500 3.500l6 6-3 .8-3.500 3.500-.5 4.700-8-8 4.700-.5L13.700 6.500zM8.800 15.200L3.500 20.500"/>',
  reply: '<path d="M9.500 6l-5.500 5 5.500 5M4 11h9.500c4 0 6.500 2.500 6.500 7"/>', forward: '<path d="M14.500 6l5.500 5-5.500 5M20 11h-9.500c-4 0-6.500 2.500-6.500 7"/>',
  copy: '<rect x="8.500" y="8.500" width="12" height="12" rx="3"/><path d="M15.500 8.500V6a2.500 2.500 0 00-2.500-2.5H6A2.500 2.500 0 003.500 6v7A2.500 2.500 0 006 15.500h2.500"/>',
  edit: '<path d="M4 20l1-4.500L16 4.500a2.100 2.100 0 013 0l.5.5a2.100 2.100 0 010 3L8.500 19zM14 6.500l3.500 3.500"/>',
  report: '<path d="M5 21V4.500h13.500L15.500 9l3 4.500H5"/>',
  smile: '<circle cx="12" cy="12" r="9.500"/><path d="M8 14.500c1 1.500 2.400 2.200 4 2.200s3-.7 4-2.2M9 9.500v.1M15 9.500v.1"/>',
  clip: '<path d="M19.500 11.500l-7.800 7.8a5 5 0 01-7-7l8.5-8.5a3.300 3.300 0 014.7 4.700l-8.5 8.5a1.700 1.700 0 01-2.4-2.4L14.500 7"/>',
  send: '<path d="M3.500 4.500L21 12 3.500 19.500 6 12zM6 12h7"/>',
  eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>',
  archive: '<rect x="3" y="4" width="18" height="5" rx="1.500"/><path d="M5 9v9a2 2 0 002 2h10a2 2 0 002-2V9M10 13h4"/>',
  poll: '<path d="M6 19.500V12M12 19.500V5M18 19.500V9.500" stroke-width="2.600"/>',
  circle: '<circle cx="12" cy="12" r="9.500"/><circle cx="12" cy="12" r="3.800"/>', clock: '<circle cx="12" cy="12" r="9.500"/><path d="M12 7v5.500l3.500 2"/>',
  talk: '<path d="M12 4c-5 0-9 3.200-9 7.300 0 2.200 1.2 4.200 3 5.5L5 21l4.500-2.4c.8.2 1.6.3 2.5.3 5 0 9-3.400 9-7.6S17 4 12 4z"/>',
  qr: '<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.5"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1.5"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1.5"/><path d="M14 14h2.5v2.5M20.5 14v.1M14 20.5h.1M18 18h2.5v2.5H18z"/>',
  bot: '<rect x="4" y="8" width="16" height="12" rx="4"/><path d="M12 8V4.500M12 4h.01M9 13.500v.5M15 13.500v.5M1.500 13v3M22.500 13v3"/>'
};
const S_ = k => vi(V[k]);
I.qr = S_('qr');
[I, MI, NI].forEach(set => Object.keys(set).forEach(k => { const n = {del: 'trash', gallery: 'photo', share: 'forward'}[k] || k; if (V[n]) set[k] = S_(n); }));
Object.assign(IC, {smile: S_('smile'), clip: S_('clip'), mic: S_('mic').replace('ico vi', 'ico vi mic'), plane: S_('send').replace('ico vi', 'ico vi plane')});

/* значки-эмодзи в кнопках и служебных местах. Текст пользователей, реакции и стикеры не трогаем */
const EM = {'←': 'back', '✕': 'x', '✓': 'check', '💬': 'talk', '🔔': 'bell', '🔕': 'mute', '📞': 'phone', '📹': 'video', '🎁': 'gift', '📷': 'camera', '🎤': 'mic', '🎙': 'mic',
  '🎬': 'film', '🖼': 'photo', '📄': 'file', '🎵': 'music', '▶': 'play', '❚': 'pause', '🗑': 'trash', '📌': 'pin', '▤': 'archive', '👁': 'eye', '📊': 'poll', '⏺': 'circle', '➤': 'send', '🎩': 'bot', '🤖': 'bot', '★': 'star'};
const CHARS = Object.keys(EM).join('|');
const ONLY = new RegExp(`^\\s*(${CHARS})\\uFE0F?❚?\\s*$`, 'u'), LEAD = new RegExp(`^\\s*(${CHARS})\\uFE0F?\\s+`, 'u');
const BODY = /^(📷 Фото|🎤 Голосовое сообщение|🎬 Видео|⏺ Видеосообщение|📞 Звонок|📹 Видеозвонок|📸 Отметил|📊 )/;
const mark = k => { const s = document.createElement('span'); s.className = 'vw'; s.innerHTML = S_(k); return s; };
function iconText(t) {
  const el = t.parentElement, v = t.data; if (!el || !v.trim() || el.closest('.picker, .emojis, .board, .react, .estat, .estats, [data-e], textarea, select, svg')) return;
  if (v.trim() === '+' && el.matches('.fab, .ring > span')) return t.replaceWith(mark('plus'));
  const inMsg = el.closest('.msg'), only = v.match(ONLY);
  if (only && el.matches('button, button i, button span:not(.cut), .av, .play, .file > span, .bar > button')) return t.replaceWith(mark(EM[only[1]]));
  const lead = v.match(LEAD); if (!lead) return;
  const service = inMsg ? el.matches('.msg > span') && BODY.test(v) : el.matches('button.btn, button.link, label.set, .music .cut, .meta, .mut, span.grow') && !el.closest('.cut.mut');
  const prev = el.matches('.item .cut.mut, .quote, .gpin .cut') && BODY.test(v);
  if (service || prev) { t.data = v.slice(lead[0].length); t.before(mark(EM[lead[1]])); }
}
function iconify(node) {
  if (node.nodeType === 3) return iconText(node);
  if (node.nodeType !== 1 || node.matches('svg, .vw')) return;
  const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT), all = [];
  while (w.nextNode()) all.push(w.currentNode);
  all.forEach(iconText);
}
new MutationObserver(list => list.forEach(m => m.type === 'characterData' ? iconText(m.target) : m.addedNodes.forEach(iconify))).observe(document.body, {childList: true, subtree: true, characterData: true});
iconify(document.body);
