# Chimney Dropper

A modular HTML5 Canvas arcade game built for Shipmas. Steer across a winter night sky, drop gift parcels into moving chimneys, build combo multipliers, and track your best score.

## Controls
- **Move:** `Left` / `Right` arrows, `A` / `D`, or drag on canvas
- **Drop Parcel:** `Space`, `Down` arrow, or click/tap canvas
- **Pause / Resume:** `P`
- **Mute / Unmute:** `M`

## Project Layout
- `index.html` — Canvas stage, HUD markup, and module entry point
- `styles.css` — Layout and theme styling
- `js/sound.js` — Synthesized Web Audio sound effects
- `js/storage.js` — `localStorage` best-score persistence
- `js/game.js` — Physics, collision detection, particles, and game loop

## Run Locally
ES modules require a local HTTP server:

```bash
npx serve .
```