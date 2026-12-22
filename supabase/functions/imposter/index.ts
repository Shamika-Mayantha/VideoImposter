// Runs the game for the static page. Players hold a random seat token; this function is the only
// thing that can read the rooms table, so nobody can look up who the impostor is.
import { createClient } from 'jsr:@supabase/supabase-js@2.49.4';
import { act, create, join, newCode, Oops, settle, view, who } from './game.js';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const TABLE = 'imposter_rooms';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, apikey, authorization', 'Access-Control-Max-Age': '86400' };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const check = (error: unknown) => { if (error) throw error; };

// Tells everyone in the room to fetch their own view. It carries no game data.
async function ping(code: string, ver: number) {
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const res = await fetch(`${Deno.env.get('SUPABASE_URL')}/realtime/v1/api/broadcast`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: key, Authorization: `Bearer ${key}` },
    body: JSON.stringify({ messages: [{ topic: `imposter-${code}`, event: 'changed', payload: { ver } }] }),
  });
  if (!res.ok) console.error('ping failed', res.status, await res.text());
}

async function openRoom(m: any) {
  const now = Date.now();
  // Finished rooms are litter: drop any nobody has touched for three hours.
  check((await db.from(TABLE).delete().lt('updated_at', new Date(now - 3 * 3600e3).toISOString())).error);
  const { count, error } = await db.from(TABLE).select('code', { count: 'exact', head: true });
  check(error);
  if ((count ?? 0) >= 500) throw new Oops('The game is full right now. Try again soon.');
  for (let i = 0; i < 6; i++) {
    const { room, me } = create(newCode(), m, now);
    const { error } = await db.from(TABLE).insert({ code: room.code, data: room, open: false });
    if (!error) return { seat: { code: room.code, token: me.token }, state: { ...view(room, me, now), ver: 1 } };
    if (error.code !== '23505') throw error; // anything but "code already taken"
  }
  throw new Oops('Could not make a room. Try again.');
}

async function listRooms() {
  const { data, error } = await db.from(TABLE).select('code, data->>name, data->>phase, data->players')
    .eq('open', true).gt('updated_at', new Date(Date.now() - 60e3).toISOString()).limit(30);
  check(error);
  return { rooms: data!.map((r: any) => ({ code: r.code, name: r.name, phase: r.phase, count: r.players.length })).filter((r: any) => r.count < 10) };
}

async function play(m: any) {
  const code = String(m.code ?? '').trim().toUpperCase().slice(0, 4);
  // Two people can act at once: each save only lands on the version it read, otherwise start over.
  for (let tries = 0; tries < 12; tries++) {
    if (tries) await new Promise(r => setTimeout(r, 20 + Math.random() * 60 * tries));
    const now = Date.now();
    const { data: row, error } = await db.from(TABLE).select('ver, data').eq('code', code).maybeSingle();
    check(error);
    if (!row) { if (m.t === 'join') throw new Oops('No room has that code. Check it with your host.'); return { gone: true }; }
    const room = row.data, before = JSON.stringify(room);
    let me = who(room, m.token), oops: string | undefined, seat, fresh = false;
    if (me) { if (now - me.seen > 10000) { fresh = now - me.seen > 40000; me.seen = now; } }
    settle(room, now);
    if (m.t === 'join') { me = join(room, m, now); seat = { code, token: me.token }; }
    else {
      if (!me) return { gone: true };
      try { act(room, me, m, now); } catch (e) { if (!(e instanceof Oops)) throw e; oops = e.message; }
    }
    if (JSON.stringify(room) === before) return { state: { ...view(room, me, now), ver: row.ver }, error: oops };

    if (!room.players.length) {
      const { data, error } = await db.from(TABLE).delete().eq('code', code).eq('ver', row.ver).select('code');
      check(error);
      if (!data!.length) continue;
      return { left: true };
    }
    const { data: saved, error: failed } = await db.from(TABLE)
      .update({ ver: row.ver + 1, data: room, open: room.settings.public, updated_at: new Date(now).toISOString() })
      .eq('code', code).eq('ver', row.ver).select('ver');
    check(failed);
    if (!saved!.length) continue;
    // A plain "still here" save is not news to anyone else.
    const quiet = (s: string) => s.replace(/"seen":\d+/g, '');
    if (fresh || quiet(JSON.stringify(room)) !== quiet(before)) (globalThis as any).EdgeRuntime.waitUntil(ping(code, row.ver + 1));
    if (m.t === 'leave') return { left: true };
    return { seat, state: { ...view(room, me, now), ver: row.ver + 1 }, error: oops };
  }
  throw new Oops('The room is busy. Try that again.');
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'POST only' }, 405);
  const body = await req.text();
  let m: any;
  try { if (body.length > 5000) throw 0; m = JSON.parse(body); } catch { return reply({ error: 'Bad request' }, 400); }
  if (!m || typeof m !== 'object') return reply({ error: 'Bad request' }, 400);
  try {
    if (m.t === 'rooms') return reply(await listRooms());
    if (m.t === 'create') return reply(await openRoom(m));
    return reply(await play(m));
  } catch (e) {
    if (e instanceof Oops) return reply({ error: e.message });
    console.error('request failed', e);
    return reply({ error: 'Something went wrong. Try again.' }, 500);
  }
});
