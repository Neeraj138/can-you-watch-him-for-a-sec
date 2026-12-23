# Can You Watch Him for a Sec?

Grandma is just getting the door. You have thirty seconds to keep an eye on Jax, a stuffed toy bonobo with very stretchy arms. He slides off the sofa, rides the robot vacuum and swings from the curtains, and when she comes back he hands you a postcard with your score and what he thought of it.

![Jax in Grandma's living room](docs/title.jpg)

It runs in the browser, in 3D with real physics. Nothing is sent anywhere: scores and postcards stay in your own browser.

## Set it up

You need [Node.js](https://nodejs.org) 20.19 or newer (or 22.12 or newer) and a browser with WebGL 2, such as a current Chrome, Edge, Firefox or Safari.

```sh
git clone https://github.com/Neeraj138/can-you-watch-him-for-a-sec.git
cd can-you-watch-him-for-a-sec
npm install
npm start
```

The game opens at <http://127.0.0.1:5175>. Press Ctrl+C in the terminal to stop it.

**Let your agent do it.** Paste this into Claude Code, Codex, Cursor or another coding agent:

> Clone https://github.com/Neeraj138/can-you-watch-him-for-a-sec, follow its AGENTS.md to set the game up, start it, and tell me the address to open.

## Play

| | |
|---|---|
| W A S D, Shift | walk, run |
| Mouse | look and aim |
| Left / right button, or Q / E | hold to grab with that arm, let go to fly |
| Space | jump, again in the air to flip, hold on a cushion to bounce |
| F | hold two seconds to hug |
| C | flop, stand up again |
| R, Esc, M | start over, pause, sound |

Phones and tablets get a thumb stick and buttons.

There are three predicaments:

- **Sofa to Orbit**: get across the room and land somewhere soft, hat included.
- **Grandma Knows**: toys don't move. Flop before she looks in.
- **Jax Was Here**: stage a moon landing for the camera with what is lying around.

A run is worth up to 100 points for love, trust, joy and rescue, and there are 24 titles to collect in the scrapbook. "Today's trouble" gives everyone the same setup for the day, and a challenge link gives a friend exactly yours.

The game picks a sharpness your computer can draw at 60 frames a second. "Picture" in the pause menu switches to always sharp.

The forest where Jax first lived is at <http://127.0.0.1:5175/jungle.html>.

## Put it online

```sh
npm run build
```

This makes `dist/`, about 80 MB, which any static host can serve from the root of a domain. Challenge links point at wherever the game is running, so friends can open them once it is hosted.

## Optional: let Jax say anything

All his lines are recorded, so the game needs nothing more. In the forest you can also type a line for him to say, which needs [Kokoro](https://github.com/hexgrad/kokoro), a speech model that runs on your own computer. With Python 3.10 to 3.12:

```sh
python3 -m venv .venv
.venv/bin/pip install -r voice/requirements.txt
HF_HUB_OFFLINE=0 .venv/bin/python voice/server.py   # the first time only: downloads the model
```

Stop it with Ctrl+C once it prints "Jax voice on 8123". From then on `npm start` runs it when it is needed. To use another Python that has Kokoro, put `JAX_PYTHON=/path/to/python` in `.env.local`.

## Where things are

- `src/play/game.js` main loop, camera, controls and screens. `ui.css` is the look.
- `src/play/hero.js` stretchy arms, flop, hug and rides. `scen.js` the three predicaments. `stage.js` the room and everything in it.
- `src/play/verdict.js` scoring, titles, setups and links. `card.js` postcards and the scrapbook. `record.js` replays.
- `src/play/sound.js` every sound effect, made in code. `render.js` drawing and shadows. `squeeze.js` packs the pictures for the graphics card while loading.
- `src/jax.js`, `src/physics.js` Jax himself, shared with the forest (`src/jungle.js`, `src/main.js`).
- `public/` models, textures and recorded lines. `film/` scripts that film the forest.

## Tests

`npm test` checks the scoring rules. The others play the real game in Chrome or Chromium. Start the game, then in a second terminal:

```sh
export CHROME=/path/to/chrome
PART=rules node test/play.mjs /tmp/out test/game.mjs   # also PART=share, PART=look
node test/play.mjs /tmp/out test/hands.mjs             # real keyboard and mouse
node test/play.mjs /tmp/out test/setups.mjs            # 120 setups
```

## Credits

- Furniture, props, fabrics, plants and sky: [Poly Haven](https://polyhaven.com) (CC0)
- Earth: NASA
- Fonts: Gochi Hand and Bricolage Grotesque (SIL Open Font License)
- Voice: [Kokoro](https://github.com/hexgrad/kokoro)
- Built with [three.js](https://threejs.org), [Rapier](https://rapier.rs), [N8AO](https://github.com/N8python/n8ao) and [Vite](https://vite.dev)
