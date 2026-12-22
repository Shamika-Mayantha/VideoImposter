// Plays a full game against the deployed function, everyone acting at once. Run: npm run test:live
import assert from 'node:assert/strict';
import { VIDEOS } from '../supabase/functions/imposter/videos.js';
const URL = 'https://qqlusijewdmwtgwlbktn.supabase.co', KEY = 'sb_publishable_0x_6DNCbL_Kczf3Tu4yQJg_YuZnYqhD';
const times = [];
const post = async m => { const t = performance.now(); const r = await fetch(URL + '/functions/v1/imposter', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY }, body: typeof m === 'string' ? m : JSON.stringify(m) }); times.push(performance.now() - t); return { status: r.status, ...(await r.json()) }; };
const N = 6, all = (ps, f) => Promise.all(ps.map(f));
const h = await post({ t: 'create', name: 'Host', av: 0 }); assert(h.seat, JSON.stringify(h));
const ps = [h.seat, ...(await all([...Array(N - 1).keys()], i => post({ t: 'join', code: h.seat.code, name: 'P' + i, av: 0 }))).map(x => { assert(x.seat, JSON.stringify(x)); return x.seat; })];
const say = (p, m) => post({ ...p, ...m }), look = p => say(p, { t: 'sync' });
let s = (await look(ps[0])).state; assert.equal(s.players.length, N); assert.equal(new Set(s.players.map(p => p.av)).size, N); console.log('PASS', N, 'players joined at the same moment');
for (const path of ['imposter_rooms?select=*', 'imposter_rooms?select=data']) { const r = await fetch(`${URL}/rest/v1/${path}`, { headers: { apikey: KEY } }); const b = await r.text(); assert(!r.ok, b); } console.log('PASS browsers cannot read the table');
await say(ps[0], { t: 'settings', hintRounds: 1, games: 1 }); await say(ps[0], { t: 'start' });
let v = await all(ps, look); const ids = v.map(x => x.state.video.id), odd = ids.findIndex(i => ids.filter(j => j === i).length === 1);
assert(odd >= 0 && new Set(ids).size === 2); v.forEach(x => assert(!/impostor|crewVideo|oddVideo|token/.test(JSON.stringify(x)))); console.log('PASS exactly one odd video, nothing leaked');
const readies = await all(ps, (p, i) => say(p, { t: 'ready', deal: v[i].state.video.deal })); readies.forEach(r => assert(!r.error, r.error));
for (let i = 0; i < N; i++) { v = await all(ps, look); assert.equal(v[0].state.phase, 'hint'); const k = v.findIndex(x => x.state.you === x.state.turn); const r = await say(ps[k], { t: 'hint', text: 'qz' + i }); assert(!r.error, r.error); }
v = await all(ps, look); assert.equal(v[0].state.phase, 'vote'); const me = v.map(x => x.state.you);
await all(ps, (p, i) => say(p, { t: 'vote', id: me[i === odd ? (odd + 1) % N : odd] }));
s = (await look(ps[0])).state; assert.equal(s.phase, 'reveal'); assert.equal(s.impostor, me[odd]); assert.equal(s.result, 'caught'); assert.equal(s.oddVideo.type, s.crewVideo.type); console.log('     pair:', s.crewVideo.title, '/', s.oddVideo.title); console.log('PASS simultaneous votes all counted, impostor revealed');
assert((await post('{bad')).status === 400); assert((await post({ t: 'join', code: 'AAAA', name: 'x' })).error); assert((await say({ code: h.seat.code, token: 'no' }, { t: 'start' })).gone); console.log('PASS junk, wrong code and fake token rejected');
for (const p of ps) assert((await say(p, { t: 'leave' })).left); assert((await look(ps[0])).gone); console.log('PASS room removed once empty');
times.sort((a, b) => a - b); console.log(`${times.length} requests, median ${times[times.length >> 1] | 0} ms, slowest ${times.at(-1) | 0} ms`);
