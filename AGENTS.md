# Setting this game up

A browser game: Vite, three.js and Rapier, plain JavaScript. No accounts, keys, database or environment variables.

1. Check `node --version`: 20.19 or newer, or 22.12 or newer. If Node is missing or older, ask the user before installing it.
2. `npm install` in the folder with `package.json`.
3. `npm test` should print `rules: all passed`.
4. `npm run dev` starts the game at http://127.0.0.1:5175. It keeps running, so start it in the background. `npm start` does the same and opens the browser.
5. Check that http://127.0.0.1:5175/ and http://127.0.0.1:5175/jax.glb both answer 200, then give the user the first address.

If port 5175 is taken, Vite uses the next free one: read the address it prints.

## Good to know

- "Kokoro not found: Jax only has his recorded lines" is normal. Live speech is optional and only used in `/jungle.html`; the README says how to add it. It is a large download, so only set it up if the user asks.
- The game needs WebGL 2 with a real graphics card for a smooth picture. A blank page usually means hardware acceleration is off in the browser.
- `npm run build` writes `dist/`. The game loads its files from `/`, so host it at the root of a domain.
- `overrides` in `package.json` is needed: N8AO asks for `postprocessing`, which the game does not use and which rejects this version of three.js. With another package manager, carry the override over.
- The browser tests need `CHROME` set to a Chrome or Chromium program.
- Everything under `public/` is a finished asset. Change the code in `src/`.
