# BMO Face

BMO's face from _Adventure Time_ as a small web page: pick an emotion, press Play, and BMO reads its message with the browser's text-to-speech while its mouth follows the sounds.

Live: https://franciskone.github.io/bmo-face/

- The whole of BMO (no arms or legs) in one screen height, made for phones (iPhone 14 first): the screen, a sideways row of expressions, and BMO's buttons.
- Buttons: the big red one plays the message (it pulses until pressed, and stops BMO while he talks), the green one opens the message and voice settings, the yellow cross steps through the expressions, the blue triangle picks one at random.
- 13 expressions (base, BMO's own, assistant states); round eyes blink by themselves.
- English voices, a British male one by default ("Google UK English Male" in Chrome, "Daniel" on iPhone); "BMO voice" raises the pitch.
- Lip sync from spelling (English and Italian rules), resynced on every word the voice reports.
- URL options: `?kiosk=1` (screen only, full window), `?emotion=love`, `?viseme=O`.
- Tests: `node --test lipsync.test.js`.

No build step: open `index.html` in a browser.

This repo is the published copy of the `face/` folder of a private project.
