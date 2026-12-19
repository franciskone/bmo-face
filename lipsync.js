// English or Italian text -> mouth shapes (visemes) with estimated timings.
// Works in the browser (window.BMOLipSync) and in Node (module.exports) so it can be tested.
(function (root) {
  "use strict";

  // Mouth shapes the face knows how to draw.
  // A, E, I, O, U: vowels. MBP: closed lips. FV: upper teeth on lower lip.
  // L: open with the tongue up (l, n, t, d, r). S: teeth together (s, z, soft c/g, sc).
  // K: half open (k, hard c/g, q). REST: the emotion's own mouth.
  var VOWELS = { a: "A", e: "E", i: "I", o: "O", u: "U" };
  var CONSONANTS = {
    m: "MBP", b: "MBP", p: "MBP",
    f: "FV", v: "FV",
    l: "L", n: "L", t: "L", d: "L", r: "L",
    s: "S", z: "S",
    k: "K", q: "K",
    j: "I", y: "I", w: "U",
  };

  // Base durations in milliseconds at speech rate 1.
  var DURATION = {
    vowel: 95,
    consonant: 65,
    doubleFactor: 1.6,
    wordGap: 40,
    shortPause: 220, // , ; :
    longPause: 380, // . ! ?
  };

  function isVowel(ch) {
    return ch !== undefined && Object.prototype.hasOwnProperty.call(VOWELS, ch);
  }

  // Lower case, accents removed: "perché" -> "perche".
  function normalizeWord(word) {
    return word
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]/g, "");
  }

  // One word -> list of { v, ms } using Italian spelling rules.
  function italianWord(word) {
    var w = normalizeWord(word);
    var out = [];
    function push(v, ms) {
      out.push({ v: v, ms: ms });
    }
    function consonant(v, isDouble) {
      push(v, DURATION.consonant * (isDouble ? DURATION.doubleFactor : 1));
    }

    var i = 0;
    while (i < w.length) {
      var ch = w[i];
      var next = w[i + 1];
      var after = w[i + 2];

      if (/[0-9]/.test(ch)) {
        // Digits are spoken as words we do not spell out: one generic syllable each.
        push("E", DURATION.vowel);
        push("L", DURATION.consonant);
        push("O", DURATION.vowel);
        i += 1;
        continue;
      }
      if (isVowel(ch)) {
        push(VOWELS[ch], DURATION.vowel);
        i += 1;
        continue;
      }
      if (ch === "h") {
        i += 1; // silent
        continue;
      }

      // A doubled consonant ("mamma", "gatto") is one longer sound.
      var isDouble = next === ch;
      if (isDouble) {
        i += 1;
        next = w[i + 1];
        after = w[i + 2];
      }

      if (ch === "c") {
        if (next === "h") {
          consonant("K", isDouble); // chiesa
          i += 2;
        } else if (next === "i" && isVowel(after)) {
          consonant("S", isDouble); // ciao: the i is silent
          i += 2;
        } else if (next === "e" || next === "i") {
          consonant("S", isDouble); // cena, cinema
          i += 1;
        } else {
          consonant("K", isDouble); // casa
          i += 1;
        }
        continue;
      }

      if (ch === "g") {
        if (next === "h") {
          consonant("K", isDouble); // ghiro
          i += 2;
        } else if (next === "n") {
          consonant("L", isDouble); // gnomo
          i += 2;
        } else if (next === "l" && after === "i") {
          consonant("L", isDouble); // figlio, gli
          i += isVowel(w[i + 3]) ? 3 : 2; // "glia": the i is silent
        } else if (next === "i" && isVowel(after)) {
          consonant("S", isDouble); // giallo: the i is silent
          i += 2;
        } else if (next === "e" || next === "i") {
          consonant("S", isDouble); // gelato, giro
          i += 1;
        } else {
          consonant("K", isDouble); // gatto
          i += 1;
        }
        continue;
      }

      if (ch === "s" && next === "c" && (after === "e" || after === "i")) {
        consonant("S", isDouble); // scena, sciare
        i += after === "i" && isVowel(w[i + 3]) ? 3 : 2;
        continue;
      }

      if (ch === "x") {
        consonant("K", false);
        consonant("S", false);
        i += 1;
        continue;
      }

      if (Object.prototype.hasOwnProperty.call(CONSONANTS, ch)) {
        consonant(CONSONANTS[ch], isDouble);
      }
      i += 1;
    }
    return mergeRepeats(out);
  }

  // English spelling is irregular: a few very common words are listed as spoken,
  // the rest go through letter-group rules that are right most of the time.
  var ENGLISH_WORDS = {
    i: "A I", im: "A I MBP", ill: "A I L", ive: "A I FV", id: "A I L",
    my: "MBP A I", by: "MBP A I", bye: "MBP A I", buy: "MBP A I", hi: "K A I", why: "U A I",
    you: "I U", your: "I O L", youre: "I O L", the: "L E", to: "L U", too: "L U", two: "L U",
    do: "L U", be: "MBP I", me: "MBP I", we: "U I", he: "K I", she: "S I",
    so: "S O", go: "K O", no: "L O", one: "U A L", are: "A L", is: "I S", was: "U O S",
    of: "O FV", what: "U O L", some: "S A MBP", come: "K A MBP", love: "L A FV", have: "K E FV",
  };

  function englishWord(word) {
    var w = normalizeWord(word);
    var out = [];
    function push(v, ms) {
      out.push({ v: v, ms: ms });
    }
    function vowel(v) {
      push(v, DURATION.vowel);
    }
    function consonant(v, isDouble) {
      push(v, DURATION.consonant * (isDouble ? DURATION.doubleFactor : 1));
    }
    if (Object.prototype.hasOwnProperty.call(ENGLISH_WORDS, w)) {
      ENGLISH_WORDS[w].split(" ").forEach(function (v) {
        if (VOWELS[v.toLowerCase()]) vowel(v);
        else consonant(v, false);
      });
      return mergeRepeats(out);
    }

    // Letter groups, longest first: [spelling, shapes, kind].
    var GROUPS = [
      ["tch", "S", "c"], ["igh", "A I", "v"],
      ["ch", "S", "c"], ["sh", "S", "c"], ["th", "L", "c"], ["ph", "FV", "c"], ["wh", "U", "c"],
      ["ck", "K", "c"], ["qu", "K U", "c"], ["ng", "K", "c"],
      ["ee", "I", "v"], ["ea", "I", "v"], ["ie", "I", "v"], ["ui", "I", "v"], ["oo", "U", "v"],
      ["ou", "O U", "v"], ["ow", "O U", "v"], ["oi", "O I", "v"], ["oy", "O I", "v"],
      ["ai", "E", "v"], ["ay", "E I", "v"], ["ey", "E I", "v"], ["au", "O", "v"], ["aw", "O", "v"],
    ];
    var SINGLE = {
      a: "A", e: "E", i: "I", o: "O", u: "A", y: "I",
      m: "MBP", b: "MBP", p: "MBP", f: "FV", v: "FV",
      l: "L", n: "L", t: "L", d: "L", r: "L",
      s: "S", z: "S", j: "S", k: "K", q: "K", h: "K", w: "U",
    };

    var LONG_VOWELS = { a: "E I", e: "I", i: "A I", o: "O U", u: "I U" };

    var i = 0;
    if (w.slice(0, 2) === "kn" || w.slice(0, 2) === "wr") i = 1; // silent k / w
    while (i < w.length) {
      var rest = w.slice(i);
      var group = null;
      for (var g = 0; g < GROUPS.length; g++) {
        if (rest.indexOf(GROUPS[g][0]) === 0) {
          group = GROUPS[g];
          break;
        }
      }
      if (group) {
        group[1].split(" ").forEach(function (v) {
          if (group[2] === "v") vowel(v);
          else consonant(v, false);
        });
        i += group[0].length;
        continue;
      }

      var ch = w[i];
      var next = w[i + 1];
      if (/[0-9]/.test(ch)) {
        vowel("E");
        consonant("L", false);
        vowel("O");
        i += 1;
        continue;
      }
      // Silent letters: final e after a consonant ("make"), "gh" after a vowel
      // ("night" is caught above), final b after m ("climb").
      if (ch === "e" && i === w.length - 1 && w.length > 2 && !isVowel(w[i - 1])) {
        i += 1;
        continue;
      }
      if (ch === "g" && next === "h") {
        i += 2;
        continue;
      }
      if (ch === "b" && i === w.length - 1 && w[i - 1] === "m") {
        i += 1;
        continue;
      }

      var isDouble = next === ch && !isVowel(ch);
      if (isDouble) i += 1;
      var after = w[i + 1];

      if (ch === "c") {
        consonant(after === "e" || after === "i" || after === "y" ? "S" : "K", isDouble); // city / cat
      } else if (ch === "g") {
        // A soft g is mostly "-ge" at the end or "dge" ("page", "bridge"); "get", "give" are hard.
        var softG = (after === "e" && i + 2 === w.length) || w[i - 1] === "d";
        consonant(softG ? "S" : "K", isDouble);
      } else if (ch === "x") {
        consonant("K", false);
        consonant("S", false);
      } else if (ch === "y" && i === 0 && isVowel(after)) {
        consonant("I", false); // yes
      } else if (isVowel(ch) && next && !isVowel(next) && w[i + 2] === "e" && i + 3 === w.length) {
        // Silent final e makes the vowel long: "make", "time", "home", "cute".
        LONG_VOWELS[ch].split(" ").forEach(vowel);
      } else if (isVowel(ch) || ch === "y") {
        vowel(SINGLE[ch]);
      } else if (Object.prototype.hasOwnProperty.call(SINGLE, ch)) {
        consonant(SINGLE[ch], isDouble);
      }
      i += 1;
    }
    return mergeRepeats(out);
  }

  // lang: "en" or "it" (a voice's lang such as "en-US" works too).
  function wordToVisemes(word, lang) {
    return /^en/i.test(lang || "") ? englishWord(word) : italianWord(word);
  }

  function mergeRepeats(frames) {
    var merged = [];
    frames.forEach(function (f) {
      var last = merged[merged.length - 1];
      if (last && last.v === f.v) {
        last.ms += f.ms;
      } else {
        merged.push({ v: f.v, ms: f.ms });
      }
    });
    return merged;
  }

  // Whole text -> timeline.
  // frames: [{ v, start, dur }] in ms; words: [{ charIndex, start }] so speech
  // "boundary" events can resync the animation to the voice.
  function buildTimeline(text, rate, lang) {
    var speed = rate > 0 ? rate : 1;
    var frames = [];
    var words = [];
    var t = 0;
    var token = /[\p{L}\p{N}'’]+|[.!?]+|[,;:]/gu;
    var m;
    while ((m = token.exec(text)) !== null) {
      var tok = m[0];
      if (/^[.!?]+$/.test(tok) || /^[,;:]$/.test(tok)) {
        var pause = /^[,;:]$/.test(tok) ? DURATION.shortPause : DURATION.longPause;
        frames.push({ v: "REST", start: t, dur: pause / speed });
        t += pause / speed;
        continue;
      }
      var visemes = wordToVisemes(tok, lang);
      if (visemes.length === 0) continue;
      words.push({ charIndex: m.index, start: t });
      visemes.forEach(function (f) {
        frames.push({ v: f.v, start: t, dur: f.ms / speed });
        t += f.ms / speed;
      });
      frames.push({ v: "REST", start: t, dur: DURATION.wordGap / speed });
      t += DURATION.wordGap / speed;
    }
    return { frames: frames, words: words, total: t };
  }

  // The viseme at a given time, or REST past the end.
  function visemeAt(timeline, ms) {
    var frames = timeline.frames;
    var lo = 0;
    var hi = frames.length - 1;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      var f = frames[mid];
      if (ms < f.start) hi = mid - 1;
      else if (ms >= f.start + f.dur) lo = mid + 1;
      else return f.v;
    }
    return "REST";
  }

  // The planned start of the word that begins at charIndex, if any.
  function wordStart(timeline, charIndex) {
    for (var i = 0; i < timeline.words.length; i++) {
      if (timeline.words[i].charIndex === charIndex) return timeline.words[i].start;
    }
    return null;
  }

  var api = {
    wordToVisemes: wordToVisemes,
    buildTimeline: buildTimeline,
    visemeAt: visemeAt,
    wordStart: wordStart,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.BMOLipSync = api;
})(typeof window !== "undefined" ? window : globalThis);
