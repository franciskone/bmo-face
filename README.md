# BMO Face

BMO's face from _Adventure Time_ as a small web page: pick an emotion, press Play, and BMO reads its message with the browser's text-to-speech while its mouth follows the sounds.

Live: https://franciskone.github.io/bmo-face/

- 13 emotions (base, BMO's own, assistant states); round eyes blink by themselves.
- English voices, "Google UK English Male" by default where Chrome has it; "BMO voice" raises the pitch.
- Lip sync from spelling (English and Italian rules), resynced on every word the voice reports.
- URL options: `?kiosk=1` (screen only, full window), `?emotion=love`, `?viseme=O`.
- Tests: `node --test lipsync.test.js`.

No build step: open `index.html` in a browser.

This repo is the published copy of the `face/` folder of a private project.
