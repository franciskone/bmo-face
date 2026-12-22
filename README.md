# BMO Face

BMO's face from _Adventure Time_ as a small web page: pick an emotion, press Play, and BMO plays its recorded Christmas message while its mouth follows the voice.

Live: https://franciskone.github.io/bmo-face/

- The whole of BMO (no arms or legs) in one screen height, made for phones (iPhone 14 first): the screen, a sideways row of expressions, and BMO's buttons.
- Christmas outfit: a Santa hat on the top edge and a knitted sweater behind the buttons; hidden in kiosk mode.
- Buttons: the big red one plays the message (it pulses until pressed, and stops BMO while he talks), the yellow cross steps through the expressions, the blue triangle picks one at random. The green one is only decoration.
- 13 expressions (base, BMO's own, assistant states); round eyes blink by themselves.
- Voice: the recording in `bmo-voice.mp3`, about 12 s.
- Lip sync: `bmo-voice.visemes.js` is a mouth-shape track computed from the recording by `tools/visemes_from_audio.py` and read against the audio's clock. After changing the recording (macOS, needs numpy): `python3 tools/visemes_from_audio.py bmo-voice.mp3 bmo-voice.visemes.js`.
- Expressions while talking: `bmo-voice.moods.js` changes BMO's expression phrase by phrase, with a quick blink at each change; the last one holds 1.5 s after the end. Picking an expression while BMO talks stops the changes for that playback.
- Releases: raise the `?v=` number on the CSS and JS links in `index.html` every time, so phones do not mix new HTML with cached files.
- URL options: `?kiosk=1` (screen only, full window), `?emotion=love`, `?viseme=O`.

No build step: open `index.html` in a browser.

This repo is the published copy of the `face/` folder of a private project.
