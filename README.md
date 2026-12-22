# Wrong Channel

A video impostor party game for 3 to 10 people, each on their own phone. Everyone watches the same viral clip, except one player who gets a different one and isn't told. Take turns giving one-word hints, then vote on who saw something else.

Play: https://shamika-mayantha.github.io/VideoImposter/
Who's On My Forehead lives on at https://shamika-mayantha.github.io/VideoImposter/forehead/

## How it fits together

- `index.html`, `style.css`, `app.js`: the page, served by GitHub Pages. No build step.
- `supabase/functions/imposter/`: the Edge Function that runs the game. `game.js` holds the rules, `videos.js` the clips.
- `supabase/migrations/`: one table, `imposter_rooms`, which browsers cannot read. That is what keeps the impostor secret.

Pushing to `main` updates the page only. Changes under `supabase/` need the function deployed again.

## Adding clips

Add a line to `videos.js` with the category, type, YouTube id, start second and name, then redeploy the function. Both clips in a round share a type, so each type needs at least two, and never two versions of one meme.

## Tests

- `npm test`: the rules, offline.
- `npm run test:live`: a full six-player game against the deployed function.
- `node tests/bots.js CODE 3`: adds practice players to your room.
