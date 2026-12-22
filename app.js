'use strict';
const $ = id => document.getElementById(id);
const app = $('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mem = {
  get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch {} },
};

// ---------- the ten TV characters ----------
const BODY = ['#31d2c8', '#ffd23f', '#e052b4', '#4cc35b', '#5b7cff', '#ff9ec4', '#ff8b2b', '#b48cff', '#d9e021', '#f4f1e8'];
const EYES = [
  '<circle cx="38" cy="54" r="5"/><circle cx="62" cy="54" r="5"/>',
  '<path d="M31 55q6-9 13 0M56 55q6-9 13 0" class="l"/>',
  '<circle cx="50" cy="52" r="11" class="l"/><circle cx="52" cy="53" r="5"/>',
  '<path d="M31 50h13M56 50h13" class="l"/><circle cx="39" cy="55" r="4"/><circle cx="64" cy="55" r="4"/>',
  '<path d="M32 49l10 9m0-9l-10 9M58 49l10 9m0-9l-10 9" class="l"/>',
];
const MOUTH = ['<path d="M41 68q9 8 18 0" class="l"/>', '<ellipse cx="50" cy="70" rx="5" ry="5"/>', '<path d="M40 70h20" class="l"/>', '<path d="M40 67h20q-2 10-10 10t-10-10z"/>', '<path d="M39 70l5-4 6 5 6-5 5 4" class="l"/>'];
function tv(i, odd) {
  const c = BODY[i % 10];
  return `<svg class="tv" viewBox="0 0 100 104" aria-hidden="true"><g stroke="#231338" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
<path d="M34 8l16 18L68 6" fill="none"/><circle cx="34" cy="8" r="3" fill="#231338"/><circle cx="68" cy="6" r="3" fill="#231338"/>
<path d="M28 90l-5 10M72 90l5 10"/><rect x="8" y="26" width="84" height="66" rx="15" fill="${c}"/></g>
<path d="M12 74v3q0 11 11 11h54q11 0 11-11v-3q0 6-11 6H23q-11 0-11-6z" fill="#231338" opacity=".18"/>
<rect x="18" y="36" width="64" height="45" rx="10" fill="${odd ? '#231338' : '#fff6ec'}" stroke="#231338" stroke-width="4"/>
<g fill="${odd ? '#ff5a36' : '#231338'}" stroke="none"><style>.l{fill:none;stroke-width:4;stroke-linecap:round;stroke-linejoin:round}</style>
<g stroke="${odd ? '#ff5a36' : '#231338'}" stroke-width="0">${EYES[i % 5]}${MOUTH[(i * 3 + (i > 4 ? 1 : 0)) % 5]}</g></g></svg>`;
}

// ---------- connection ----------
// The rules run in a Supabase Edge Function. Realtime only says "something changed"; each player
// then fetches their own view, so nobody's browser ever holds the impostor's name early.
const SB_URL = 'https://qqlusijewdmwtgwlbktn.supabase.co';
const SB_KEY = 'sb_publishable_0x_6DNCbL_Kczf3Tu4yQJg_YuZnYqhD'; // publishable: safe in a web page
let state = null, shown = '', skew = 0, seenNote = null, failing = false;
let me = { name: '', av: Math.floor(Math.random() * 10) };
try { me = { ...me, ...JSON.parse(localStorage.getItem('wc-me') || '{}') }; } catch {}
const seat = () => { try { return JSON.parse(mem.get('wc-seat')); } catch { return null; } };
const address = code => location.pathname + (code ? '?room=' + code : '');

// Clips this browser has met, oldest first. Sent when entering a room so a new room does not repeat them.
const met = () => { try { const a = JSON.parse(localStorage.getItem('wc-met')); return Array.isArray(a) ? a : []; } catch { return []; } };
function remember(...clips) {
  const ids = clips.filter(Boolean).map(v => v.id), old = met();
  if (!ids.length || ids.every(id => old.includes(id))) return;
  try { localStorage.setItem('wc-met', JSON.stringify([...old.filter(id => !ids.includes(id)), ...ids].slice(-200))); } catch {}
}

async function tell(m) {
  if (m.t === 'create' || m.t === 'join') m = { ...m, seen: met() };
  const mine = seat(), before = mine?.token;
  let out;
  try {
    const res = await fetch(SB_URL + '/functions/v1/imposter', {
      method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY },
      body: JSON.stringify({ ...mine, ...m }), signal: AbortSignal.timeout(12000),
    });
    out = await res.json();
    if (failing) { failing = false; toast('Back online'); }
  } catch {
    if (!failing || !['sync', 'rooms'].includes(m.t)) toast('Connection trouble. Trying again…');
    failing = true;
    return;
  }
  if (seat()?.token !== before) return; // joined or left while this was in flight
  receive(out, m);
}
function receive(out, m) {
  if (out.error) toast(out.error);
  if (out.rooms) { if (!state) drawRooms(out.rooms); return; }
  if (out.seat) { mem.set('wc-seat', JSON.stringify(out.seat)); history.replaceState(null, '', address(out.seat.code)); listen(out.seat.code); }
  if (out.left || out.gone) {
    const was = state;
    mem.set('wc-seat', null); state = null; shown = ''; stopVideo(); listen(null);
    if (out.left) history.replaceState(null, '', address());
    home(); tell({ t: 'rooms' });
    if (out.gone && was) toast('You are no longer in that room.');
    return;
  }
  const s = out.state;
  if (!s || (state && s.code === state.code && s.ver < state.ver)) return;
  skew = s.now - Date.now();
  state = s;
  remember(s.video, s.crewVideo, s.oddVideo);
  if (s.note && s.note.id !== seenNote) { seenNote = s.note.id; toast(s.note.text); }
  const same = JSON.stringify({ ...s, now: 0, ver: 0 });
  if (same !== shown) { shown = same; render(); }
}
let sb = null, line = null;
function listen(code) {
  if (line) { sb.removeChannel(line); line = null; }
  if (!code || !window.supabase) return; // without live updates the polling below still works
  sb ||= window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: false } });
  line = sb.channel('imposter-' + code).on('broadcast', { event: 'changed' }, ({ payload }) => { if (!state || payload.ver > state.ver) sync(); });
  line.subscribe();
}
let syncing = false, again = false, lastSync = 0;
async function sync() {
  if (!seat()) return;
  if (syncing) { again = true; return; }
  syncing = true; lastSync = Date.now();
  await tell({ t: 'sync' });
  syncing = false;
  if (again) { again = false; sync(); }
}
setInterval(() => {
  if (!seat()) return;
  const late = state?.deadline && Date.now() + skew > state.deadline + 300;
  const live = line?.state === 'joined';
  if (Date.now() - lastSync > (late ? 1500 : live ? 9000 : 2500)) sync();
}, 500);
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
addEventListener('online', sync);

let toastTimer;
function toast(text) { const t = $('toast'); t.textContent = text; t.className = 'on'; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.className = '', 3500); }

// ---------- home ----------
function home() {
  screen = 'home'; $('leave').hidden = true; $('where').textContent = '';
  const invited = (new URLSearchParams(location.search).get('room') || '').toUpperCase().slice(0, 4);
  app.innerHTML = `<div class="home"><section>
    <h1>Who's on the wrong channel?</h1>
    <p class="lead">Everyone watches the same clip, except one of you. That person doesn't know it's them.</p>
    <div class="wall">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => tv(i, i === 4)).join('')}</div>
  </section>
  <section class="panel">
    <label for="name">Your name<input id="name" maxlength="14" autocomplete="nickname" value="${esc(me.name)}" placeholder="What friends call you"></label>
    <div><b>Your TV</b><div class="faces" id="faces" style="margin-top:6px">${BODY.map((_, i) => `<button data-av="${i}" aria-label="TV ${i + 1}" aria-pressed="${i === me.av}">${tv(i)}</button>`).join('')}</div></div>
    <label for="code">Room code<input id="code" maxlength="4" autocomplete="off" autocapitalize="characters" value="${esc(invited)}" placeholder="4 letters from your host"></label>
    <div class="row"><button id="join" class="alt">Join room</button><button id="host">Host a room</button></div>
    <div><h3>Public rooms</h3><ul class="list" id="rooms" style="margin-top:8px"></ul></div>
  </section></div>
  <section class="steps"><h2>How a round goes</h2><div>
    <p><b>Watch.</b> You each get a 30-second clip on your own screen. One of you gets a different clip.</p>
    <p><b>Hint.</b> Take turns saying one word about it. Too obvious and the impostor catches on. Too vague and you look guilty.</p>
    <p><b>Vote.</b> Pick who saw something else. Catch them and the crew scores. Miss, and the impostor takes 3 points.</p>
  </div></section>`;
  drawRooms([]);
}
function drawRooms(rooms) {
  const el = $('rooms'); if (!el) return;
  el.innerHTML = rooms.length ? rooms.map(r => `<li><span>${esc(r.name)}<br><span class="tag">${r.count} of 10, ${r.phase === 'lobby' ? 'waiting to start' : 'mid-game'}</span></span><button class="alt" data-room="${esc(r.code)}">Join</button></li>`).join('')
    : '<li class="soft">None open right now. Host one and make it public.</li>';
}
setInterval(() => { if (!seat() && !document.hidden) tell({ t: 'rooms' }); }, 12000);
let entering = false;
async function enter(m) {
  if (entering) return;
  me.name = $('name').value.trim();
  if (!me.name) { toast('Add your name first.'); $('name').focus(); return; }
  try { localStorage.setItem('wc-me', JSON.stringify(me)); } catch {}
  entering = true;
  $('join').disabled = $('host').disabled = true;
  await tell({ ...m, name: me.name, av: me.av });
  entering = false;
  if ($('join')) $('join').disabled = $('host').disabled = false;
}

// ---------- game screens ----------
let screen = '', choice = null, draft = '';
const person = id => (state.cast || []).find(p => p.id === id) || state.players.find(p => p.id === id) || { name: 'Someone', av: 0 };
const isHost = () => state.you === state.host;
const hostName = () => esc(person(state.host).name);

function render() {
  const s = state;
  $('leave').hidden = false;
  $('where').textContent = s.phase === 'lobby' ? s.code : `Round ${s.game} of ${s.settings.games}`;
  // The watch screen holds a live player, so it is only rebuilt for a new deal.
  const key = s.phase === 'watch' ? 'watch' + (s.video ? s.video.deal : '') : s.phase;
  const fresh = key !== screen;
  if (fresh) { stopVideo(); choice = null; draft = ''; scrollTo(0, 0); }
  screen = key;
  ({ lobby, watch, hint, vote, reveal, final })[s.phase](fresh);
  tick();
}

function seg(key, label, opts, fmt) {
  return `<fieldset class="seg"><legend>${label}</legend><div>${opts.map(o => `<button data-set="${key}" data-val='${JSON.stringify(o)}' aria-pressed="${state.settings[key] === o}" ${isHost() ? '' : 'disabled'}>${fmt ? fmt(o) : o}</button>`).join('')}</div></fieldset>`;
}
function lobby() {
  const s = state, n = s.players.filter(p => p.online).length, focus = document.activeElement?.id;
  app.innerHTML = `<div class="two"><section class="panel">
    <div><b>${esc(s.name)}</b><div class="code">${s.code}</div></div>
    <button id="copy" class="alt">Copy invite link</button>
    <h3>${s.players.length} of 10 players</h3>
    <ul class="list">${s.players.map(p => `<li class="${p.online ? '' : 'off'}">${tv(p.av)}<span>${esc(p.name)}${p.id === s.you ? ' (you)' : ''}</span>${p.id === s.host ? '<span class="tag">Host</span>' : isHost() ? `<button class="quiet" data-kick="${p.id}" aria-label="Remove ${esc(p.name)}">Remove</button>` : p.online ? '' : '<span class="tag">Reconnecting</span>'}</li>`).join('')}</ul>
  </section><section class="panel"><h2>Game settings</h2>
    <label for="category">Clips about<select id="category" ${isHost() ? '' : 'disabled'}>${['Everything', ...s.categories].map(c => `<option ${c === s.settings.category ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
    ${seg('games', 'Rounds', [1, 3, 5, 7])}${seg('hintRounds', 'Hints each', [1, 2, 3, 4])}${seg('hintTime', 'Seconds per hint', [20, 30, 45, 60])}
    ${seg('public', 'Who can join', [false, true], v => v ? 'Anyone' : 'Code only')}
    ${isHost() ? `<button id="start" ${n < 3 ? 'disabled' : ''}>${n < 3 ? `Need ${3 - n} more to start` : 'Start game'}</button>` : `<p class="soft">Waiting for ${hostName()} to start.</p>`}
    <p class="soft">On a voice call? Mute your mic while the clips play, so nobody hears yours.</p>
  </section></div>`;
  if (focus && $(focus)) $(focus).focus();
}

function watch(fresh) {
  const s = state, done = s.ready.includes(s.you);
  if (fresh) {
    app.innerHTML = s.playing ? `<div class="mid"><div class="turn"><h2>Your clip. Keep it to yourself.</h2><span class="clock" id="clock" aria-label="Seconds left to watch"></span></div>
      <div class="set"><div class="screen"><div id="yt"></div><div class="cover" id="cover"><button id="play">Play my clip</button><p>Sound on, mic off</p></div></div></div>
      <div class="meter"><i id="played" style="transform:scaleX(0)"></i></div>
      <button id="ready">I watched it</button>
      <div class="row"><a class="btn" id="yout" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${encodeURIComponent(s.video.id)}&t=${Number(s.video.start)}s">Won't play? Open on YouTube</a></div>
      <div class="panel"><h3 id="wn"></h3><ul class="list" id="wl"></ul><div id="rd"></div></div></div>`
      : `<div class="mid"><h2>You're in next round</h2><p>They're watching their clips now.</p><div class="panel"><h3 id="wn"></h3><ul class="list" id="wl"></ul></div></div>`;
  }
  const left = s.cast.filter(c => !s.ready.includes(c.id)).length;
  $('wn').textContent = left ? `Waiting on ${left}` : 'Everyone is ready';
  $('wl').innerHTML = s.cast.map(c => `<li>${tv(c.av)}<span>${esc(c.name)}</span><span class="tag">${s.ready.includes(c.id) ? 'Ready' : 'Watching'}</span></li>`).join('');
  if ($('ready')) { $('ready').disabled = done; $('ready').textContent = done ? 'Ready. Waiting for the others' : 'I watched it'; }
  if (done) { stopVideo(); $('cover').hidden = false; $('cover').innerHTML = '<p>Think of a sneaky one-word hint</p>'; }
  if ($('rd')) $('rd').innerHTML = isHost() ? '<button id="redeal" class="plain wide">A clip is broken: give everyone new ones</button>' : '';
}

function board(asVotes) {
  const s = state;
  return s.cast.map(c => {
    const said = s.hints.filter(h => h.id === c.id);
    const chips = said.length ? said.map(h => h.text ? `<b>${esc(h.text)}</b>` : '<i>said nothing</i>').join('') : '<i>no hint yet</i>';
    const inner = `${tv(c.av)}<span>${esc(c.name)}${c.id === s.you ? ' (you)' : ''}</span><span class="chips">${chips}</span>`;
    if (!asVotes) return `<div class="said ${s.turn === c.id ? 'now' : ''}">${inner}</div>`;
    const mine = (s.myVote || choice) === c.id;
    return `<button class="said" data-vote="${c.id}" aria-pressed="${mine}" ${c.id === s.you || s.myVote || !s.playing ? 'disabled' : ''}>${inner}</button>`;
  }).join('');
}
function hint() {
  const s = state, mine = s.turn === s.you, p = person(s.turn), old = $('word');
  if (old) draft = old.value;
  const hadFocus = document.activeElement === old && old;
  app.innerHTML = `<div class="mid"><div class="panel">
    <div class="turn">${tv(p.av)}<div><h2>${mine ? 'Your turn' : esc(p.name)}</h2><p>${mine ? 'One word about your clip' : 'is picking a word'}. Hint ${s.hintRound} of ${s.settings.hintRounds}.</p></div><span class="clock" id="clock"></span></div>
    <div class="meter"><i id="left"></i></div>
    ${mine ? `<form id="say" class="row"><label for="word" style="flex:1 1 200px">Your hint<input id="word" maxlength="20" autocomplete="off" value="${esc(draft)}" placeholder="One word"></label><button style="align-self:end">Say it</button></form>` : ''}
    </div><div class="board">${board(false)}</div></div>`;
  if (mine && (hadFocus || !old)) $('word').focus({ preventScroll: true });
  if (!mine) draft = '';
}
function vote() {
  const s = state, voters = s.cast.length;
  app.innerHTML = `<div class="mid"><div class="turn"><div><h2>Who saw something else?</h2><p>${s.voted.length} of ${voters} votes in</p></div><span class="clock" id="clock"></span></div>
    <div class="board">${board(true)}</div>
    ${s.playing ? `<button id="lock" ${s.myVote || !choice ? 'disabled' : ''}>${s.myVote ? 'Vote locked in' : choice ? `Vote for ${esc(person(choice).name)}` : 'Pick someone'}</button>` : '<p>You can vote from next round.</p>'}</div>`;
}
const clip = (v, label) => `<div class="clip"><h3>${label}</h3><img src="https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/hqdefault.jpg" alt=""><a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}&t=${Number(v.start)}s">${esc(v.title)}</a></div>`;
function reveal() {
  const s = state, imp = person(s.impostor), caught = s.result === 'caught', last = s.game >= s.settings.games;
  app.innerHTML = `<div class="verdict">${tv(imp.av, true)}<div><h1>${s.impostor === s.you ? 'It was you' : `It was ${esc(imp.name)}`}</h1><p class="lead"><b>${caught ? 'Caught. The crew wins this round.' : 'Nobody pinned it down. The impostor gets away.'}</b></p></div></div>
    <div class="two"><section class="panel">${clip(s.crewVideo, 'The crew saw')}${clip(s.oddVideo, `${esc(imp.name)} saw`)}</section>
    <section class="panel"><h3>Votes and points</h3><ul class="list">${s.cast.map(c => `<li>${tv(c.av, c.id === s.impostor)}<span>${esc(c.name)}<br><span class="tag">${s.votes[c.id] ? `voted ${esc(person(s.votes[c.id]).name)}` : "didn't vote"}</span></span><b>+${s.gains[c.id] || 0}</b></li>`).join('')}</ul>
    <div class="board">${board(false)}</div>
    ${isHost() ? `<button id="next">${last ? 'Final scores' : 'Next round'}</button>` : `<p class="soft">Waiting for ${hostName()} to continue.</p>`}</section></div>`;
}
function final() {
  const s = state, rank = [...s.players].sort((a, b) => b.score - a.score), top = rank.filter(p => p.score === rank[0].score);
  app.innerHTML = `<div class="mid"><div class="verdict">${tv(rank[0].av)}<h1>${top.length > 1 ? `${top.length}-way tie` : `${esc(rank[0].name)} wins`}</h1></div>
    <div class="panel"><ul class="list podium">${rank.map(p => `<li>${tv(p.av)}<span>${esc(p.name)}</span><b>${p.score} ${p.score === 1 ? 'point' : 'points'}</b></li>`).join('')}</ul>
    ${isHost() ? '<button id="again">Play again</button>' : `<p class="soft">Waiting for ${hostName()} to start another.</p>`}</div></div>`;
}
function tick() {
  if (!state || !state.deadline) return;
  const left = Math.max(0, state.deadline - Date.now() - skew) / 1000;
  if ($('clock')) $('clock').textContent = Math.ceil(left);
  if ($('left')) { const f = Math.min(1, left / state.settings.hintTime); $('left').style.transform = `scaleX(${f})`; $('left').parentNode.classList.toggle('low', left < 8); }
}
setInterval(tick, 200);

// ---------- video ----------
const CLIP = 30;
let player = null, apiReady = null, playTimer = null;
function loadApi() {
  return apiReady ||= new Promise((ok, no) => {
    window.onYouTubeIframeAPIReady = ok;
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { apiReady = null; no(); };
    document.head.append(s);
  });
}
function cover(text, button) { const c = $('cover'); if (!c) return; c.hidden = false; c.innerHTML = `<p>${text}</p>${button ? `<button id="play">${button}</button>` : ''}`; }
async function playVideo() {
  const v = state.video, deal = v.deal;
  cover('Tuning in…');
  try { await loadApi(); } catch { return cover("YouTube didn't load. Use the link below.", 'Try again'); }
  if (state?.phase !== 'watch' || state.video?.deal !== deal || !$('yt')) return;
  stopVideo();
  let seen = false;
  player = new YT.Player('yt', {
    videoId: v.id, width: '100%', height: '100%',
    playerVars: { autoplay: 1, start: v.start, controls: 0, playsinline: 1, rel: 0, disablekb: 1, fs: 0, iv_load_policy: 3 },
    events: {
      onReady: e => { e.target.playVideo(); $('cover').hidden = true; },
      onStateChange: e => {
        if (e.data === 1 && !seen) {
          seen = true;
          playTimer = setInterval(() => {
            const at = player.getCurrentTime() - v.start;
            if ($('played')) $('played').style.transform = `scaleX(${Math.max(0, Math.min(1, at / CLIP))})`;
            if (at >= CLIP) end();
          }, 250);
        }
        if (e.data === 0) end();
      },
      onError: () => { stopVideo(); cover("This clip won't play here. Open it on YouTube, or ask the host for new ones."); },
    },
  });
  function end() { stopVideo(); cover("That's your clip", 'Watch again'); }
}
function stopVideo() {
  clearInterval(playTimer);
  if (!player) return;
  try { player.destroy(); } catch {}
  player = null;
  const box = document.querySelector('.screen');
  if (box && !$('yt')) { const d = document.createElement('div'); d.id = 'yt'; box.prepend(d); }
}

// ---------- input ----------
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.av) { me.av = +d.av; $('faces').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); }
  else if (d.room) enter({ t: 'join', code: d.room });
  else if (d.set) tell({ t: 'settings', [d.set]: JSON.parse(d.val) });
  else if (d.kick) tell({ t: 'kick', id: d.kick });
  else if (d.vote) { choice = d.vote; vote(); tick(); }
  else switch (b.id) {
    case 'join': if ($('code').value.trim().length !== 4) { toast('Enter the 4-letter room code.'); $('code').focus(); } else enter({ t: 'join', code: $('code').value }); break;
    case 'host': enter({ t: 'create' }); break;
    case 'leave': tell({ t: 'leave' }); break;
    case 'start': case 'next': b.disabled = true; await tell({ t: b.id, game: state.game }); b.disabled = false; break;
    case 'redeal': b.disabled = true; await tell({ t: 'redeal', deal: state.video?.deal }); b.disabled = false; break;
    case 'again': tell({ t: 'lobby' }); break;
    case 'play': playVideo(); break;
    case 'ready': b.disabled = true; stopVideo(); tell({ t: 'ready', deal: state.video.deal }); break;
    case 'lock': b.disabled = true; tell({ t: 'vote', id: choice }); break;
    case 'copy': {
      const link = location.origin + address(state.code);
      // Clipboard access needs https or localhost, so on plain Wi-Fi addresses show the link instead.
      try { await navigator.clipboard.writeText(link); toast('Invite link copied'); } catch { toast(link); }
    }
  }
});
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'say') tell({ t: 'hint', text: $('word').value }); });
document.addEventListener('change', e => { if (e.target.id === 'category') tell({ t: 'settings', category: e.target.value }); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target.id === 'code' || e.target.id === 'name')) $($('code').value ? 'join' : 'host').click(); });

if (seat()) { listen(seat().code); sync(); } else { home(); tell({ t: 'rooms' }); }
