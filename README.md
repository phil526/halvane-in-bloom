# Halvane in Bloom

A cosy tap-to-tidy garden game. Help Rowan and Gran bring the overgrown old town of Halvane back to bloom with a little help from Hazel the dormouse, Barnaby the badger, the beaver twins and the ducklings. No timers, no way to fail.

**Play:** https://phil526.github.io/halvane-in-bloom/

Works with touch (phone, iPad), mouse and keyboard, and an Xbox controller in Edge.

## Build

`python3 tools/build.py` inlines `assets/` and `src/` into `dist/index.html`; copy it to `index.html` at the root for Pages.

Checks: `node tools/playthrough.js` clears all three squares; `node tools/screens.js` screenshots the main screens.

All art was hand-directed and painted in ChatGPT; sounds are made live with Web Audio.
