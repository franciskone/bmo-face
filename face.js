// Draws BMO's face as SVG markup for an emotion, a mouth shape and a blink.
(function (root) {
  "use strict";

  var INK = "#1F3A33";
  var MOUTH = "#2E6E62";
  var TONGUE = "#E88A8A";
  var CHEEK = "#F4A3A3";
  var TEETH = "#FFFFFF";
  var HEART = "#E0403A";

  var LEFT = { x: 270, y: 190 };
  var RIGHT = { x: 530, y: 190 };
  var MOUTH_X = 400;
  var MOUTH_Y = 320;

  var EMOTIONS = [
    { id: "neutral", label: "Neutral", group: "Base" },
    { id: "happy", label: "Happy", group: "Base" },
    { id: "sad", label: "Sad", group: "Base" },
    { id: "angry", label: "Angry", group: "Base" },
    { id: "surprised", label: "Surprised", group: "Base" },
    { id: "superHappy", label: "Super happy", group: "BMO" },
    { id: "love", label: "In love", group: "BMO" },
    { id: "sleepy", label: "Sleepy", group: "BMO" },
    { id: "confused", label: "Confused", group: "BMO" },
    { id: "wink", label: "Wink", group: "BMO" },
    { id: "listening", label: "Listening", group: "Assistant" },
    { id: "thinking", label: "Thinking", group: "Assistant" },
    { id: "error", label: "Error", group: "Assistant" },
  ];

  // Emotions whose eyes are round dots, so they can blink.
  var BLINKS = {
    neutral: true, happy: true, sad: true, angry: true, surprised: true,
    confused: true, listening: true, thinking: true,
  };

  function dot(p, r, dx, dy) {
    return '<circle cx="' + (p.x + (dx || 0)) + '" cy="' + (p.y + (dy || 0)) + '" r="' + r + '" fill="' + INK + '"/>';
  }
  function glint(p, r, dx, dy) {
    return '<circle cx="' + (p.x + (dx || 0) + r * 0.35) + '" cy="' + (p.y + (dy || 0) - r * 0.35) + '" r="' + r * 0.3 + '" fill="#FFFFFF"/>';
  }
  function stroke(d, width) {
    return '<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="' + (width || 12) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  function closedEye(p) {
    return stroke("M" + (p.x - 30) + " " + p.y + " Q" + p.x + " " + (p.y + 12) + " " + (p.x + 30) + " " + p.y);
  }
  function heart(p) {
    var x = p.x;
    var y = p.y;
    return '<path d="M' + x + " " + (y + 30) + " C" + (x - 48) + " " + (y - 2) + " " + (x - 30) + " " + (y - 38) + " " + x + " " + (y - 14) +
      " C" + (x + 30) + " " + (y - 38) + " " + (x + 48) + " " + (y - 2) + " " + x + " " + (y + 30) + ' Z" fill="' + HEART + '"/>';
  }
  function cheeks() {
    return '<ellipse cx="205" cy="265" rx="34" ry="16" fill="' + CHEEK + '"/>' +
      '<ellipse cx="595" cy="265" rx="34" ry="16" fill="' + CHEEK + '"/>';
  }

  function eyes(emotion, blink) {
    if (blink && BLINKS[emotion]) return closedEye(LEFT) + closedEye(RIGHT);
    switch (emotion) {
      case "happy":
        return dot(LEFT, 18) + dot(RIGHT, 18) + cheeks();
      case "sad":
        return dot(LEFT, 16, 0, 12) + dot(RIGHT, 16, 0, 12) +
          stroke("M230 158 L300 138", 10) + stroke("M500 138 L570 158", 10);
      case "angry":
        return dot(LEFT, 16, 0, 6) + dot(RIGHT, 16, 0, 6) +
          stroke("M228 140 L302 166", 11) + stroke("M498 166 L572 140", 11);
      case "surprised":
        return dot(LEFT, 26) + glint(LEFT, 26) + dot(RIGHT, 26) + glint(RIGHT, 26) +
          stroke("M236 128 Q270 104 304 128", 10) + stroke("M496 128 Q530 104 564 128", 10);
      case "superHappy":
        return stroke("M236 204 Q270 160 304 204", 14) + stroke("M496 204 Q530 160 564 204", 14) + cheeks();
      case "love":
        return heart(LEFT) + heart(RIGHT) + cheeks();
      case "sleepy":
        return stroke("M238 198 Q270 214 302 198", 12) + stroke("M498 198 Q530 214 562 198", 12) +
          '<g class="zzz" fill="' + INK + '" font-family="Fredoka, sans-serif" font-weight="700">' +
          '<text x="610" y="130" font-size="34">z</text><text x="645" y="95" font-size="48">Z</text></g>';
      case "confused":
        return dot(LEFT, 14, 0, 6) + dot(RIGHT, 22) + stroke("M498 136 Q530 116 562 130", 10);
      case "wink":
        return dot(LEFT, 18) + stroke("M496 196 Q530 172 564 196", 12) + cheeks();
      case "listening":
        return dot(LEFT, 20) + glint(LEFT, 20) + dot(RIGHT, 20) + glint(RIGHT, 20) +
          '<g class="waves" fill="none" stroke="' + INK + '" stroke-width="8" stroke-linecap="round">' +
          '<path d="M650 170 Q664 190 650 210"/><path d="M672 152 Q696 190 672 228"/><path d="M694 134 Q728 190 694 246"/></g>';
      case "thinking":
        return dot(LEFT, 16, 12, -14) + dot(RIGHT, 16, 12, -14) +
          '<g class="dots" fill="' + INK + '"><circle cx="620" cy="110" r="9"/><circle cx="652" cy="96" r="12"/><circle cx="690" cy="78" r="15"/></g>';
      case "error":
        return stroke("M246 166 L294 214 M294 166 L246 214", 12) + stroke("M506 166 L554 214 M554 166 L506 214", 12);
      default:
        return dot(LEFT, 18) + dot(RIGHT, 18);
    }
  }

  // The emotion's own mouth, shown when BMO is not speaking.
  function restMouth(emotion) {
    switch (emotion) {
      case "happy":
        return openSmile(120, 70);
      case "sad":
        return stroke("M350 345 Q400 305 450 345", 10);
      case "angry":
        return '<rect x="348" y="314" width="104" height="26" rx="8" fill="' + TEETH + '" stroke="' + INK + '" stroke-width="8"/>' +
          stroke("M352 327 L448 327", 5);
      case "surprised":
        return '<ellipse cx="' + MOUTH_X + '" cy="' + (MOUTH_Y + 4) + '" rx="30" ry="38" fill="' + MOUTH + '"/>';
      case "superHappy":
        return openSmile(170, 100);
      case "love":
        return openSmile(90, 46);
      case "sleepy":
        return '<ellipse cx="' + MOUTH_X + '" cy="' + MOUTH_Y + '" rx="14" ry="11" fill="' + MOUTH + '"/>';
      case "confused":
        return stroke("M345 330 Q370 312 395 330 T445 330", 10);
      case "wink":
        return stroke("M352 322 Q410 352 456 306", 10);
      case "listening":
        return stroke("M370 320 Q400 336 430 320", 10);
      case "thinking":
        return stroke("M378 332 L440 320", 10);
      case "error":
        return stroke("M340 330 L364 312 L388 330 L412 312 L436 330 L460 312", 9);
      default:
        return stroke("M352 318 Q400 340 448 318", 10);
    }
  }

  // A D-shaped open smile with a tongue.
  function openSmile(w, h) {
    var l = MOUTH_X - w / 2;
    var r = MOUTH_X + w / 2;
    var top = MOUTH_Y - h * 0.3;
    var bottom = top + h;
    return '<path d="M' + l + " " + top + " Q" + MOUTH_X + " " + (top + 10) + " " + r + " " + top + " Q" + r + " " + bottom + " " + MOUTH_X + " " + bottom +
      " Q" + l + " " + bottom + " " + l + ' ' + top + ' Z" fill="' + MOUTH + '"/>' +
      '<ellipse cx="' + MOUTH_X + '" cy="' + (bottom - h * 0.2) + '" rx="' + w * 0.25 + '" ry="' + h * 0.18 + '" fill="' + TONGUE + '"/>';
  }

  // An open mouth of a given size, with optional teeth and tongue.
  function openMouth(w, h, opts) {
    var o = opts || {};
    var l = MOUTH_X - w / 2;
    var r = MOUTH_X + w / 2;
    var top = MOUTH_Y - h / 2;
    var bottom = MOUTH_Y + h / 2;
    var shape;
    if (o.round) {
      shape = '<ellipse cx="' + MOUTH_X + '" cy="' + MOUTH_Y + '" rx="' + w / 2 + '" ry="' + h / 2 + '" fill="' + MOUTH + '"/>';
    } else {
      shape = '<path d="M' + l + " " + MOUTH_Y + " C" + l + " " + top + " " + r + " " + top + " " + r + " " + MOUTH_Y +
        " C" + r + " " + bottom + " " + l + " " + bottom + " " + l + " " + MOUTH_Y + ' Z" fill="' + MOUTH + '"/>';
    }
    var extra = "";
    if (o.tongue) {
      extra += '<ellipse cx="' + MOUTH_X + '" cy="' + (bottom - h * 0.22) + '" rx="' + w * 0.26 + '" ry="' + h * 0.16 + '" fill="' + TONGUE + '"/>';
    }
    if (o.tongueUp) {
      extra += '<ellipse cx="' + MOUTH_X + '" cy="' + (top + h * 0.3) + '" rx="' + w * 0.2 + '" ry="' + h * 0.18 + '" fill="' + TONGUE + '"/>';
    }
    if (o.teeth) {
      extra += '<rect x="' + (l + w * 0.18) + '" y="' + (MOUTH_Y - h * 0.32) + '" width="' + w * 0.64 + '" height="' + h * (o.teeth === "full" ? 0.64 : 0.3) + '" rx="4" fill="' + TEETH + '"/>';
    }
    return shape + extra;
  }

  function visemeMouth(viseme, emotion) {
    switch (viseme) {
      case "A":
        return openMouth(110, 84, { tongue: true });
      case "E":
        return openMouth(124, 48, { teeth: "top" });
      case "I":
        return openMouth(136, 30, { teeth: "full" });
      case "O":
        return openMouth(66, 76, { round: true });
      case "U":
        return openMouth(42, 44, { round: true });
      case "MBP":
        return stroke("M352 322 Q400 328 448 322", 12);
      case "FV":
        return openMouth(104, 30, { teeth: "top" }) + stroke("M356 330 Q400 340 444 330", 7);
      case "L":
        return openMouth(92, 48, { tongueUp: true });
      case "S":
        return openMouth(114, 26, { teeth: "full" });
      case "K":
        return openMouth(82, 40, {});
      default:
        return restMouth(emotion);
    }
  }

  function render(state) {
    return eyes(state.emotion, state.blink) + visemeMouth(state.viseme || "REST", state.emotion);
  }

  root.BMOFace = { EMOTIONS: EMOTIONS, render: render };
})(window);
