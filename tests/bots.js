// Fills a room with practice players so you can try the game alone: node tests/bots.js CODE [count]
const URL = 'https://qqlusijewdmwtgwlbktn.supabase.co/functions/v1/imposter', KEY = 'sb_publishable_0x_6DNCbL_Kczf3Tu4yQJg_YuZnYqhD';
const [code, count = 3] = process.argv.slice(2);
if (!code) { console.log('Usage: node tests/bots.js CODE [count]'); process.exit(1); }
const post = m => fetch(URL, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY }, body: JSON.stringify(m) }).then(r => r.json());
const wait = ms => new Promise(r => setTimeout(r, ms)), any = a => a[Math.floor(Math.random() * a.length)];
const WORDS = 'fast round loud classic wild smooth risky shiny outside patient wow heavy gravity colourful skilled sudden crowd tiny warm teamwork iconic furry chaos repeat ouch'.split(' ');
['Dot', 'Static', 'Remy', 'Pixel', 'Juno', 'Moss', 'Kit', 'Fig', 'Bo'].slice(0, +count).forEach(async (name, i) => {
  const j = await post({ t: 'join', code, name, av: i + 1 });
  if (!j.seat) return console.log(name, j.error);
  const say = m => post({ ...j.seat, ...m });
  const end = Date.now() + 30 * 60e3;
  while (Date.now() < end) {
    await wait(1500 + Math.random() * 1500);
    const { state: s, gone } = await say({ t: 'sync' }).catch(() => ({}));
    if (gone) return;
    if (!s?.playing) continue;
    if (s.phase === 'watch' && !s.ready.includes(s.you)) await say({ t: 'ready', deal: s.video.deal });
    if (s.phase === 'hint' && s.turn === s.you) await say({ t: 'hint', text: any(WORDS.filter(w => !s.hints.some(h => h.text === w))) });
    if (s.phase === 'vote' && !s.myVote) await say({ t: 'vote', id: any(s.cast.filter(c => c.id !== s.you)).id });
  }
});
