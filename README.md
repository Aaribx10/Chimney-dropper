# Santa Gift Game

Santa Gift Game is a small winter arcade game built with plain HTML5 Canvas, CSS, and JavaScript. I skipped frameworks, bundlers, and external art or audio packs—everything you see and hear is drawn and synthesized right in the browser.

## How it plays
You steer a sleigh across a snowy village skyline while three brick chimneys slide along the rooftop below. The idea is pretty straightforward: time your drops, account for the sleigh's momentum, and land wrapped parcels straight down the flues.

- **Chain Multiplier:** Every chimney you hit in a row bumps your multiplier up by 1 (up to `8x`), so taking your time pays off way more than spamming drops.
- **Speed Ramp:** As your score climbs, the chimneys gradually move faster, making it harder to keep a streak alive.
- **Lives:** Missing a chimney and hitting the roof costs a life (`♦`). Lose all three and dawn breaks, ending the run.
- **High Scores:** Your best score is saved locally in your browser so you have something to beat next time you play.

## Controls
- **Steer:** `Left` / `Right` arrow keys, `A` / `D`, or drag on the canvas (works on touchscreens too)
- **Drop Parcel:** `Space`, `Down` arrow, or click / tap
- **Pause / Resume:** `P` (or the Pause button at the top)
- **Mute / Unmute:** `M` (or the SFX toggle button)

## Running it locally
Since `script.js` uses native ES modules (`<script type="module">`), opening `index.html` directly from your file manager (`file://`) usually gets blocked by browser CORS rules. Just serve the folder with a quick local server instead:

With Node:
    npx serve .

Or with Python:
    python -m http.server 8000

Then open the `localhost` link it prints out.

## Files in the repo
Everything lives in the root folder to keep things simple:
- `index.html` — The cabinet frame, scoreboard, canvas, and the start/pause/game-over screen.
- `styles.css` — Slate-and-brass color palette, `Georgia` + `Courier New` typography, and offset buttons.
- `storage.js` — A small `localStorage` helper (`soot_and_ribbon.hi`) wrapped in `try/catch` so private/incognito browsers don't throw errors.
- `sound.js` — A lightweight Web Audio API sound setup for the falling whistle, the bell chime (which pitches up with your chain), and the muffled roof thud.
- `script.js` — The main game loop using capped delta-time (`dt <= 0.05s`) so movement feels the same on 60Hz and high-refresh screens. Handles sleigh movement, parcel physics, chimney smoke, sparks, skyline drawing, and controls.

## Small details I tuned
- Parcels carry `0.32x` of the sleigh's horizontal speed when dropped, so you have to lead your shots a bit while moving.
- A faint dashed line hangs under the sleigh to help you line up drops without cluttering the sky.
- Chimneys do a quick little bounce when you score, and the sleigh tilts into turns with a trailing scarf.
- Up to 4 parcels can be in the air at once, with a `0.28s` cooldown so you don't accidentally double-drop.

## Hosting
It's just static files with no build step, so you can drop the folder straight onto GitHub Pages, Netlify, Vercel, or any static host.

## AI Declaration
I used AI tools lightly during this project for brainstorming ideas, visual direction, and quick reference checks (like Web Audio ramps and delta-time math). The game feel, layout choices, testing, and final code edits were directed and put together by me.
