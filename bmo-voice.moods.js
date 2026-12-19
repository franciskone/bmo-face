// BMO's expressions during the recorded message, as [start_ms, emotion].
// Edited by hand: the times follow the pauses in bmo-voice.mp3.
window.BMOVoiceMoods = {
  track: [
    [0, "superHappy"], // "Merry Christmas, Anya!"
    [1800, "wink"], // "It's me,"
    [2600, "happy"], // "Beemo!"
    [3550, "sad"], // "Right now I'm just a face on a screen."
    [6150, "thinking"], // the pause: an idea comes
    [6400, "surprised"], // "Use your present…"
    [6900, "happy"], // "…to build me a body,"
    [8800, "superHappy"], // "and then we can play video games…"
    [10600, "love"], // "together!"
  ],
  holdAfterEndMs: 1500, // the last expression stays this long before going back to the chosen one
};
