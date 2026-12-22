// Plays whole games against the rules with a fake clock. Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { act, create, join, settle, view, Oops, CATEGORIES } from '../supabase/functions/imposter/game.js';
import { VIDEOS } from '../supabase/functions/imposter/videos.js';

let now = 1e12;
function room(n) {
  const { room: r, me } = create('TEST', { name: 'P0', av: 0 }, now);
  return { r, ps: [me, ...Array.from({ length: n - 1 }, (_, i) => join(r, { name: 'P' + (i + 1), av: 0 }, now))] };
}
const see = (r, p) => view(r, p, now);
const pass = (r, ms, awake) => { now += ms; awake.forEach(p => { p.seen = now; }); settle(r, now); };
const readyAll = (r, ps) => ps.forEach(p => act(r, p, { t: 'ready', deal: r.round.deal }, now));
function hintAll(r, ps) { let n = 0; while (r.phase === 'hint') act(r, ps.find(p => p.id === see(r, ps[0]).turn), { t: 'hint', text: `qz${n++}` }, now); return n; }

test('three rounds: one odd video, no leaks, right scores', () => {
  const { r, ps } = room(4), host = ps[0];
  assert.equal(new Set(r.players.map(p => p.av)).size, 4);
  act(r, host, { t: 'start' }, now);
  const want = Object.fromEntries(ps.map(p => [p.id, 0]));
  for (let g = 1; g <= 3; g++) {
    const seen = ps.map(p => see(r, p).video.id), odd = ps.filter((_, i) => seen.filter(v => v === seen[i]).length === 1);
    assert.equal(odd.length, 1);
    const imp = odd[0], noLeak = () => ps.forEach(p => { const s = JSON.stringify(see(r, p)); assert(!/impostor|crewVideo|oddVideo|token|"votes"/.test(s), s); });
    noLeak(); readyAll(r, ps); noLeak();
    assert.equal(hintAll(r, ps), 8); noLeak();
    const mate = ps.find(p => p !== imp), escape = g === 2;
    ps.forEach(p => act(r, p, { t: 'vote', id: (escape ? (p === mate ? imp : mate) : (p === imp ? mate : imp)).id }, now));
    const s = see(r, host);
    assert.equal(s.impostor, imp.id); assert.equal(s.result, escape ? 'escaped' : 'caught');
    if (escape) { want[imp.id] += 3; want[mate.id] += 1; } else ps.forEach(p => { if (p !== imp) want[p.id] += 2; });
    act(r, host, { t: 'next', game: g }, now); act(r, host, { t: 'next', game: g }, now); // a double tap must not skip
  }
  assert.equal(r.phase, 'final');
  ps.forEach(p => assert.equal(p.score, want[p.id]));
  act(r, host, { t: 'lobby' }, now); assert.equal(r.phase, 'lobby');
});
test('hints: turn order, one word, no repeats, no title words', () => {
  const { r, ps } = room(3); act(r, ps[0], { t: 'start' }, now); readyAll(r, ps);
  const turn = () => ps.find(p => p.id === see(r, ps[0]).turn), t = turn();
  const bad = (p, text) => assert.throws(() => act(r, p, { t: 'hint', text }, now), Oops);
  bad(ps.find(p => p !== t), 'early'); bad(t, ''); bad(t, 'two words'); bad(t, 'x'.repeat(25));
  const mine = t.id === r.round.impostor ? r.round.oddVideo : r.round.crewVideo, w = mine.title.split(/[^A-Za-z]+/).find(x => x.length > 3);
  if (w) bad(t, w.toUpperCase());
  act(r, t, { t: 'hint', text: 'Zing' }, now); bad(turn(), 'zing');
});
test('votes: no self vote, no changing, tie means escape', () => {
  const { r, ps } = room(4); act(r, ps[0], { t: 'start' }, now); readyAll(r, ps); hintAll(r, ps);
  const v = (a, b) => act(r, ps[a], { t: 'vote', id: ps[b].id }, now);
  v(0, 0); assert.equal(see(r, ps[0]).voted.length, 0);
  v(0, 1); v(0, 2); assert.equal(see(r, ps[0]).myVote, ps[1].id);
  v(1, 0); v(2, 0); v(3, 1); assert.equal(r.round.result, 'escaped');
});
test('only the host controls the game, and only with allowed values', () => {
  const { r, ps } = room(3);
  act(r, ps[1], { t: 'start' }, now); act(r, ps[1], { t: 'settings', games: 7 }, now); act(r, ps[1], { t: 'kick', id: ps[2].id }, now);
  assert.equal(r.phase, 'lobby'); assert.equal(r.settings.games, 3); assert.equal(r.players.length, 3);
  act(r, ps[0], { t: 'settings', games: 99, hintTime: -1, category: 'x' }, now); assert.deepEqual([r.settings.games, r.settings.hintTime, r.settings.category], [3, 30, 'Everything']);
  act(r, ps[0], { t: 'kick', id: ps[2].id }, now); assert.throws(() => act(r, ps[0], { t: 'start' }, now), Oops);
});
test('clock: a silent room still reaches the reveal', () => {
  const { r, ps } = room(3); act(r, ps[0], { t: 'start' }, now);
  for (let i = 0; i < 40 && r.phase !== 'reveal'; i++) pass(r, 15000, ps);
  assert.equal(r.phase, 'reveal'); assert.equal(r.round.hints.length, 6); assert(r.round.hints.every(h => h.text === null)); assert.equal(r.round.result, 'escaped');
});
test('dropouts: skipped when away, host moves, late joiner sits out, too few cancels', () => {
  const { r, ps } = room(4), [h, a, b, c] = ps; act(r, h, { t: 'start' }, now);
  [a, b, c].forEach(p => act(r, p, { t: 'ready', deal: r.round.deal }, now)); assert.equal(r.phase, 'watch');
  pass(r, 50000, [a, b, c]); assert.equal(r.phase, 'hint'); assert.equal(r.host, a.id);
  const late = join(r, { name: 'P1' }, now); assert.equal(late.name, 'P1 2'); assert.equal(see(r, late).playing, false);
  act(r, b, { t: 'leave' }, now); assert.equal(r.phase, 'hint');
  act(r, c, { t: 'leave' }, now); assert.equal(r.phase, 'lobby'); assert(r.note);
});
test('ten seats at most, and videos do not repeat until a category runs dry', () => {
  const { r, ps } = room(10); assert.throws(() => join(r, { name: 'x' }, now), Oops);
  act(r, ps[0], { t: 'settings', category: 'Animals' }, now); act(r, ps[0], { t: 'start' }, now);
  const seen = new Set();
  for (let i = 0; i < 8; i++) { assert.equal(r.round.crewVideo.type, r.round.oddVideo.type); for (const v of [r.round.crewVideo, r.round.oddVideo]) { assert(!seen.has(v.id)); seen.add(v.id); } act(r, ps[0], { t: 'redeal', deal: r.round.deal }, now); }
  assert.equal(r.phase, 'watch');
});
test('video list is well formed', () => {
  assert.equal(new Set(VIDEOS.map(v => v.id)).size, VIDEOS.length);
  for (const v of VIDEOS) assert(/^[\w-]{11}$/.test(v.id) && v.title && Number.isInteger(v.start), v.title);
  for (const c of CATEGORIES) assert(VIDEOS.filter(v => v.cat === c).length >= 6, c);
  for (const v of VIDEOS) assert(VIDEOS.some(o => o !== v && o.cat === v.cat && o.type === v.type), 'no partner: ' + v.title);
  console.log(VIDEOS.length, 'videos');
});
test('clips: unique, well formed, and every type has a real choice', () => {
  assert.equal(new Set(VIDEOS.map(v => v.id)).size, VIDEOS.length);
  const n = {};
  for (const v of VIDEOS) { assert.match(v.id, /^[\w-]{11}$/); assert(Number.isInteger(v.start) && v.title && v.cat); (n[v.type] ||= new Set()).add(v.cat); }
  for (const [type, cats] of Object.entries(n)) { assert.equal(cats.size, 1, type); assert(VIDEOS.filter(v => v.type === type).length >= 8, type); }
});
const redeal = (r, host) => { act(r, host, { t: 'redeal', deal: r.round.deal }, now); return [r.round.crewVideo, r.round.oddVideo]; };
test('no clip comes back until its pool runs dry, and types do not repeat back to back', () => {
  const { r, ps } = room(3); act(r, ps[0], { t: 'start' }, now);
  const seen = new Set([r.round.crewVideo.id, r.round.oddVideo.id]); let type = r.round.crewVideo.type;
  for (let i = 0; i < 120; i++) for (const v of [redeal(r, ps[0])[0], r.round.oddVideo]) {
    assert(!seen.has(v.id), `repeat of ${v.title} on deal ${i}`); seen.add(v.id);
    if (v === r.round.crewVideo) { assert.notEqual(v.type, type); type = v.type; }
  }
});
test('a small category recycles the oldest clips first and never gets stuck', () => {
  const { r, ps } = room(3); act(r, ps[0], { t: 'settings', category: 'Fails' }, now); act(r, ps[0], { t: 'start' }, now);
  let before = [];
  for (let i = 0; i < 300; i++) {
    const [a, b] = redeal(r, ps[0]); assert.equal(a.cat, 'Fails'); assert.equal(a.type, b.type); assert.notEqual(a.id, b.id);
    assert(!before.slice(-10).some(id => id === a.id || id === b.id), 'too soon'); before.push(a.id, b.id);
  }
});
test('a new room skips clips its players met elsewhere, and ignores junk', () => {
  const met = VIDEOS.slice(0, 150).map(v => v.id);
  const { room: r, me } = create('NEXT', { name: 'A', seen: met.slice(0, 75) }, now);
  join(r, { name: 'B', seen: met.slice(75) }, now); join(r, { name: 'C', seen: ['junk', 5, null, met[0]] }, now); join(r, { name: 'D', seen: 'x' }, now);
  assert.equal(r.used.length, 150);
  act(r, me, { t: 'start' }, now);
  for (let i = 0; i < 60; i++) redeal(r, me).forEach(v => assert(!met.includes(v.id)));
});
