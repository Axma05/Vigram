/* Аудио- и видеозвонки один на один (WebRTC). Сигналы идут через таблицу signals */
let call = null, signalChannel = null;
const ICE = {iceServers: [{urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302']}]};
const sig = (to, kind, data) => db.from('signals').insert({recipient: to, kind, data});
const sigErr = e => /signals|schema cache|does not exist/.test(e.message) && !/row-level/.test(e.message) ? 'Сначала выполните stage13.sql в Supabase' : e.message;

function callButtons() {
  const bar = document.querySelector('.chat .bar');
  if (!bar || !S.peer || S.peer === me.id || bar.querySelector('.callbtn')) return;
  const btn = (video, icon, label) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ib callbtn'; b.textContent = icon; b.ariaLabel = label; b.onclick = () => startCall(S.peer, video); bar.querySelector('.gift-btn').before(b); };
  btn(false, '📞', 'Позвонить'); btn(true, '📹', 'Видеозвонок');
}
function callsStart() {
  callsStop();
  signalChannel = db.channel('calls-' + me.id)
    .on('postgres_changes', {event: 'INSERT', schema: 'public', table: 'signals', filter: 'recipient=eq.' + me.id}, p => onSignal(p.new))
    .subscribe(async s => {
      if (s !== 'SUBSCRIBED') return;
      const {data} = await db.from('signals').select('*').eq('recipient', me.id).order('id', {ascending: false}).limit(1);
      const x = data?.[0];
      if (x?.kind === 'offer' && Date.now() - new Date(x.created_at) < 40000) onSignal(x);
    });
}
function callsStop() { if (call) finish(false); if (signalChannel) db.removeChannel(signalChannel); signalChannel = null; }

async function onSignal(x) {
  const d = x.data;
  if (x.kind === 'offer') {
    if (call) return call.id !== d.id && sig(x.sender, 'end', {id: d.id, busy: true});
    await people([x.sender]);
    if (call) return;
    call = {id: d.id, peer: x.sender, video: d.video, offer: d.sdp, incoming: true};
    call.timer = setTimeout(() => finish(false), 45000);
    screenCall(d.video ? 'Входящий видеозвонок' : 'Входящий звонок');
    navigator.vibrate?.([400, 200, 400, 200, 400]);
    return;
  }
  if (!call || call.id !== d.id || call.peer !== x.sender) return;
  if (x.kind === 'answer' && call.pc) { clearTimeout(call.timer); await call.pc.setRemoteDescription({type: 'answer', sdp: d.sdp}); status('Соединение…'); }
  if (x.kind === 'end') { toast(d.busy ? 'Абонент занят' : 'Звонок завершён'); finish(false); }
}
async function prepare(c) {
  c.stream = await navigator.mediaDevices.getUserMedia({audio: true, video: c.video ? {facingMode: 'user'} : false});
  if (call !== c) { c.stream.getTracks().forEach(t => t.stop()); throw new Error('cancelled'); }
  const pc = c.pc = new RTCPeerConnection(ICE);
  c.stream.getTracks().forEach(t => pc.addTrack(t, c.stream));
  pc.ontrack = e => { const v = document.getElementById('remote'); if (v) v.srcObject = e.streams[0]; };
  pc.onconnectionstatechange = () => {
    if (call !== c) return;
    if (pc.connectionState === 'connected' && !c.since) {
      c.since = Date.now(); clearTimeout(c.timer);
      c.tick = setInterval(() => status(clock(Math.floor((Date.now() - c.since) / 1000))), 1000);
    }
    if (pc.connectionState === 'failed') { toast('Не удалось соединиться. Попробуйте без VPN или через Wi‑Fi.'); finish(true); }
  };
  const self = document.getElementById('local'); if (self && c.video) self.srcObject = c.stream;
}
/* ждём сетевые адреса (не дольше 3 секунд), чтобы отправить всё одним сообщением */
const gathered = pc => new Promise(ok => {
  if (pc.iceGatheringState === 'complete') return ok();
  pc.onicegatheringstatechange = () => pc.iceGatheringState === 'complete' && ok();
  setTimeout(ok, 3000);
});
async function startCall(peer, video) {
  if (call || !peer) return;
  const c = call = {id: String(Date.now()) + Math.random().toString(36).slice(2, 7), peer, video};
  screenCall('Вызов…');
  try {
    await prepare(c);
    await c.pc.setLocalDescription(await c.pc.createOffer());
    await gathered(c.pc);
    if (call !== c) return;
    const {error} = await sig(peer, 'offer', {id: c.id, video, sdp: c.pc.localDescription.sdp});
    if (error) { toast(sigErr(error)); return finish(false); }
    c.sent = true;
    c.timer = setTimeout(() => { toast('Не отвечает'); finish(true); }, 40000);
  } catch (e) { if (call === c) { toast('Нет доступа к микрофону или камере'); finish(false); } }
}
async function accept() {
  const c = call; if (!c || !c.incoming || c.pc) return;
  clearTimeout(c.timer); status('Соединение…');
  document.querySelector('#call [data-c=yes]')?.remove();
  try {
    await prepare(c);
    await c.pc.setRemoteDescription({type: 'offer', sdp: c.offer});
    await c.pc.setLocalDescription(await c.pc.createAnswer());
    await gathered(c.pc);
    if (call !== c) return;
    const {error} = await sig(c.peer, 'answer', {id: c.id, sdp: c.pc.localDescription.sdp});
    if (error) { toast(sigErr(error)); finish(true); }
  } catch (e) { if (call === c) { toast('Нет доступа к микрофону или камере'); finish(true); } }
}
function finish(notify) {
  const c = call; if (!c) return;
  call = null; clearTimeout(c.timer); clearInterval(c.tick);
  c.stream?.getTracks().forEach(t => t.stop()); c.pc?.close();
  document.getElementById('call')?.remove();
  if (notify) sig(c.peer, 'end', {id: c.id});
  if (!c.incoming && c.sent) {
    const n = c.since ? Math.round((Date.now() - c.since) / 1000) : 0;
    db.from('messages').insert({recipient: c.peer, body: `${c.video ? '📹 Видеозвонок' : '📞 Звонок'} · ${c.since ? clock(n) : 'без ответа'}`}).select().single()
      .then(({data}) => { if (data) { upsert(data); feed(true); list(); } });
  }
  db.from('signals').delete().eq('sender', me.id).eq('recipient', c.peer).then(() => {});
}
function status(t) { const el = document.getElementById('cstate'); if (el) el.textContent = t; }
function screenCall(text) {
  const c = call, p = S.people[c.peer];
  const el = document.createElement('div'); el.id = 'call'; el.className = c.video ? 'video' : '';
  el.innerHTML = `<video id="remote" autoplay playsinline></video><video id="local" autoplay playsinline muted></video>
    <div class="who">${p ? avatar(p, true) : ''}<h2>${esc(p?.name || '')}</h2><div id="cstate">${text}</div></div>
    <div class="cbtns">${c.incoming ? '<button type="button" data-c="yes" class="yes">📞<span>Принять</span></button>' : ''}<button type="button" data-c="mic">🎙<span>Микрофон</span></button><button type="button" data-c="no" class="no">✕<span>Завершить</span></button></div>`;
  document.body.append(el);
  el.onclick = e => {
    const a = e.target.closest('[data-c]')?.dataset.c;
    if (a === 'yes') accept();
    if (a === 'no') finish(true);
    if (a === 'mic') { const t = call?.stream?.getAudioTracks()[0]; if (!t) return; t.enabled = !t.enabled; e.target.closest('button').classList.toggle('off', !t.enabled); }
  };
}
