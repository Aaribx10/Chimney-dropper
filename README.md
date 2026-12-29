# Santa Gift Game

A small rooftop delivery game I put together for Shipmas. You pilot a sleigh over a sleepy winter village and try to drop wrapped parcels down moving brick chimneys before missing three times.

## How to Play
- **Steer:** `←` / `→` or `A` / `D` (you can also click and drag on the canvas)
- **Drop a parcel:** `Space`, `↓`, or click/tap
- **Pause:** `P`
- **Mute / unmute SFX:** `M`

Landing consecutive drops builds your chain multiplier up to `8x`. Chimneys speed up gradually as your score climbs, so you have to lead your drops a bit using the sleigh's momentum.

## Running It Locally
Since `script.js` is loaded as an ES module, opening `index.html` directly via `file://` will get blocked by browser CORS rules. Just serve the folder with whatever you have handy:

```bash
npx serve .
```

or with Python:

```bash
python -m http.server 8000
```

## What's Inside
-index.html
-style.css
-script.js
-sound.js
-storage.js

## Notes
- Everything renders on a fixed `800×560` HTML5 Canvas that scales down cleanly on smaller screens.
- Tested with keyboard and pointer/touch drag.