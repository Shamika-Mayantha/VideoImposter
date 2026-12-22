// The rules of Wrong Channel, with no network or storage in here so they can be tested directly.
// A room is plain JSON. A player is only ever shown their own video until the reveal.
import { VIDEOS } from './videos.js';

export const CATEGORIES = [...new Set(VIDEOS.map(v => v.cat))];
const IDS = new Set(VIDEOS.map(v => v.id)), SEEN_MAX = 200;
const MIN = 3, MAX = 10, AVATARS = 10;
const OPTIONS = { hintTime: [20, 30, 45, 60], hintRounds: [1, 2, 3, 4], games: [1, 3, 5, 7] };
const WATCH_LIMIT = 150, VOTE_LIMIT = 90;
const AWAY_MS = 45000;   // quiet this long: the room stops waiting for you
const GONE_MS = 180000;  // quiet this long: you lose your seat

const rand = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const pick = a => a[rand(a.length)];
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clean = (s, n) => String(s ?? '').replace(/\p{C}/gu, '').replace(/\s+/g, ' ').trim().slice(0, n);
const words = s => s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 3);

export class Oops extends Error {} // a message meant for the player
export const newCode = () => Array.from({ length: 4 }, () => pick([...'BCDFGHJKLMNPQRSTVWXZ'])).join('');

const online = (p, now) => now - p.seen < AWAY_MS;
const active = (r, now) => r.players.filter(p => online(p, now));
const find = (r, id) => r.players.find(p => p.id === id);
const inRound = (r, p) => !!r.round && r.round.cast.some(c => c.id === p.id);
const turnId = g => g.order[g.turn % g.order.length];

export function create(code, m, now) {
  const r = {
    code, name: '', players: [], host: null, phase: 'lobby', game: 0, round: null, deadline: null, used: [],
    settings: { hintTime: 30, hintRounds: 2, games: 3, public: false, category: 'Everything' },
  };
  const me = join(r, m, now);
  r.host = me.id;
  r.name = `${me.name}'s room`;
  return { room: r, me };
}
export function join(r, m, now) {
  if (r.players.length >= MAX) throw new Oops('That room is full (10 players).');
  const base = clean(m.name, 14) || 'Player';
  let name = base;
  for (let i = 2; r.players.some(x => x.name.toLowerCase() === name.toLowerCase()); i++) name = `${base} ${i}`;
  const taken = new Set(r.players.map(x => x.av));
  const want = Number.isInteger(m.av) && m.av >= 0 && m.av < AVATARS ? m.av : 0;
  const av = !taken.has(want) ? want : [...Array(AVATARS).keys()].find(i => !taken.has(i)) ?? want;
  const p = { id: hex(4), token: hex(16), name, av, score: 0, seen: now };
  r.players.push(p);
  // Clips this player met in earlier rooms count as seen here too. r.used runs oldest to newest.
  if (Array.isArray(m.seen)) {
    const known = new Set(m.seen.slice(-SEEN_MAX).filter(id => IDS.has(id) && !r.used.includes(id)));
    r.used.unshift(...known);
  }
  return p;
}
export const who = (r, token) => typeof token === 'string' && token ? r.players.find(p => p.token === token) : undefined;

export function view(r, me, now) {
  const s = {
    now, code: r.code, name: r.name, phase: r.phase, you: me.id, host: r.host,
    settings: r.settings, categories: CATEGORIES, deadline: r.deadline, game: r.game,
    players: r.players.map(p => ({ id: p.id, name: p.name, av: p.av, online: online(p, now), score: p.score })),
  };
  if (r.note) s.note = r.note;
  const g = r.round;
  if (!g) return s;
  s.playing = inRound(r, me);
  s.cast = g.cast;
  s.hints = g.hints;
  if (r.phase === 'watch') {
    s.ready = g.ready;
    if (s.playing) { const v = me.id === g.impostor ? g.oddVideo : g.crewVideo; s.video = { id: v.id, start: v.start, deal: g.deal }; }
  }
  if (r.phase === 'hint') { s.turn = turnId(g); s.hintRound = Math.floor(g.turn / g.order.length) + 1; }
  if (r.phase === 'vote') { s.voted = Object.keys(g.votes); s.myVote = g.votes[me.id] || null; }
  if (r.phase === 'reveal' || r.phase === 'final') {
    Object.assign(s, { impostor: g.impostor, votes: g.votes, result: g.result, gains: g.gains, crewVideo: g.crewVideo, oddVideo: g.oddVideo });
  }
  return s;
}

function deal(r, now) {
  // Both videos are the same type (two cats, two news interviews), so the impostor's honest hints
  // still sound right. A type is out once it has fewer than two clips this room has not seen.
  const cat = r.settings.category, pool = VIDEOS.filter(v => cat === 'Everything' || v.cat === cat);
  const usable = () => { const f = pool.filter(v => !r.used.includes(v.id)); return f.filter(v => f.some(o => o !== v && o.type === v.type)); };
  let fresh = usable();
  while (!fresh.length) { // all seen: bring back the half seen longest ago
    const seen = r.used.filter(id => pool.some(v => v.id === id)), back = new Set(seen.slice(0, Math.ceil(seen.length / 2)));
    r.used = r.used.filter(id => !back.has(id));
    fresh = usable();
  }
  const last = r.round?.crewVideo.type, other = fresh.filter(v => v.type !== last);
  const { type } = pick(other.length ? other : fresh);
  const [a, b] = shuffle(fresh.filter(v => v.type === type));
  r.used.push(a.id, b.id);
  const cast = active(r, now).map(p => ({ id: p.id, name: p.name, av: p.av }));
  r.round = {
    cast, crewVideo: a, oddVideo: b, impostor: pick(cast).id, order: shuffle(cast.map(c => c.id)),
    turn: 0, hints: [], votes: {}, ready: [], result: null, gains: {}, deal: hex(6),
  };
  r.phase = 'watch';
  r.deadline = now + WATCH_LIMIT * 1000;
}
function toLobby(r) { r.phase = 'lobby'; r.round = null; r.game = 0; r.deadline = null; }
function startHints(r, now) { r.phase = 'hint'; startTurn(r, now); }
function pushHint(r, text) {
  const g = r.round;
  g.hints.push({ id: turnId(g), round: Math.floor(g.turn / g.order.length) + 1, text });
  g.turn++;
}
function startTurn(r, now) {
  const g = r.round;
  while (g.turn < g.order.length * r.settings.hintRounds) {
    const p = find(r, turnId(g));
    if (p && online(p, now)) { r.deadline = now + r.settings.hintTime * 1000; return; }
    pushHint(r, null); // away or gone: do not make the room wait
  }
  r.phase = 'vote';
  r.deadline = now + VOTE_LIMIT * 1000;
}
function reveal(r) {
  const g = r.round, tally = {};
  r.deadline = null;
  for (const v of Object.values(g.votes)) tally[v] = (tally[v] || 0) + 1;
  const top = Math.max(0, ...Object.values(tally));
  const leaders = Object.keys(tally).filter(k => tally[k] === top);
  const caught = leaders.length === 1 && leaders[0] === g.impostor;
  g.result = caught ? 'caught' : 'escaped';
  // Crew: 1 for a catch, plus 1 for a personal correct vote. Impostor: 3 for surviving.
  for (const c of g.cast) {
    const n = c.id === g.impostor ? (caught ? 0 : 3) : (caught ? 1 : 0) + (g.votes[c.id] === g.impostor ? 1 : 0);
    g.gains[c.id] = n;
    const p = find(r, c.id);
    if (p) p.score += n;
  }
  r.phase = 'reveal';
}

// There is no always-on server, so time passes here: every request first catches the room up.
export function settle(r, now) {
  r.players = r.players.filter(p => now - p.seen < GONE_MS);
  if (!r.players.length) return;
  const h = find(r, r.host);
  if (!h || !online(h, now)) r.host = (active(r, now)[0] || h || r.players[0]).id;
  for (let i = 0; i < 100; i++) {
    const g = r.round;
    if (!g || !['watch', 'hint', 'vote'].includes(r.phase)) return;
    if (r.players.filter(p => inRound(r, p)).length < MIN) {
      toLobby(r);
      r.note = { id: hex(4), text: 'Too many people left, so the round was called off.' };
      return;
    }
    const late = r.deadline !== null && now >= r.deadline;
    const waiting = active(r, now).filter(p => inRound(r, p));
    if (r.phase === 'watch') {
      if (!late && !(waiting.length && waiting.every(p => g.ready.includes(p.id)))) return;
      startHints(r, now);
    } else if (r.phase === 'hint') {
      const p = find(r, turnId(g));
      if (!late && p && online(p, now)) return;
      pushHint(r, null);
      startTurn(r, now);
    } else {
      if (!late && !(waiting.length && waiting.every(p => g.votes[p.id]))) return;
      reveal(r);
    }
  }
}

export function act(r, me, m, now) {
  const g = r.round, host = r.host === me.id;
  const enough = text => { if (active(r, now).length < MIN) throw new Oops(text); };
  switch (m.t) {
    case 'leave':
      r.players = r.players.filter(p => p !== me);
      break;
    case 'settings':
      if (!host || r.phase !== 'lobby') return;
      for (const k of Object.keys(OPTIONS)) if (OPTIONS[k].includes(m[k])) r.settings[k] = m[k];
      if (typeof m.public === 'boolean') r.settings.public = m.public;
      if (m.category === 'Everything' || CATEGORIES.includes(m.category)) r.settings.category = m.category;
      break;
    case 'kick':
      if (host && r.phase === 'lobby' && m.id !== me.id) r.players = r.players.filter(p => p.id !== m.id);
      break;
    case 'start':
      if (!host || r.phase !== 'lobby') return;
      enough('You need at least 3 players.');
      r.players = active(r, now);
      r.players.forEach(p => { p.score = 0; });
      r.game = 1;
      delete r.note;
      deal(r, now);
      break;
    case 'redeal': // a video that will not load: everyone gets new ones and a new impostor
      if (!host || r.phase !== 'watch' || m.deal !== g.deal) return;
      enough('You need at least 3 players.');
      deal(r, now);
      break;
    case 'ready':
      if (r.phase === 'watch' && inRound(r, me) && m.deal === g.deal && !g.ready.includes(me.id)) g.ready.push(me.id);
      break;
    case 'hint': {
      if (r.phase !== 'hint' || turnId(g) !== me.id) throw new Oops("It isn't your turn any more.");
      const text = clean(m.text, 40);
      if (!text) throw new Oops('Type one word first.');
      if (/\s/.test(text)) throw new Oops('One word only.');
      if (text.length > 20) throw new Oops('Keep it under 20 letters.');
      if (g.hints.some(h => h.text && h.text.toLowerCase() === text.toLowerCase())) throw new Oops('Someone already said that. Try another word.');
      const title = words((me.id === g.impostor ? g.oddVideo : g.crewVideo).title);
      if (words(text).some(w => title.includes(w))) throw new Oops("That word is in your video's title. Be sneakier.");
      pushHint(r, text);
      startTurn(r, now);
      break;
    }
    case 'vote':
      if (r.phase !== 'vote' || !inRound(r, me) || g.votes[me.id] || m.id === me.id || !g.cast.some(c => c.id === m.id)) return;
      g.votes[me.id] = m.id;
      break;
    case 'next':
      if (!host || r.phase !== 'reveal' || m.game !== r.game) return;
      if (r.game >= r.settings.games) { r.phase = 'final'; break; }
      enough('You need at least 3 players for another round.');
      r.game++;
      deal(r, now);
      break;
    case 'lobby':
      if (host && ['reveal', 'final'].includes(r.phase)) toLobby(r);
      break;
    default: return;
  }
  settle(r, now);
}
