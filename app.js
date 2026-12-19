// Wires the face, BMO's buttons and the recorded voice with its lip sync.
(function () {
  "use strict";

  var Face = window.BMOFace;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  var params = new URLSearchParams(window.location.search);
  var state = {
    emotion: Face.EMOTIONS.some(function (e) { return e.id === params.get("emotion"); }) ? params.get("emotion") : "superHappy",
    viseme: params.get("viseme") || "REST", // ?viseme=O shows one mouth shape, for checking
    blink: false,
  };

  var faceEl = document.getElementById("face");
  var emotionsEl = document.getElementById("emotions");
  var playEl = document.getElementById("play");
  var playLabelEl = document.getElementById("play-label");
  var randomEl = document.getElementById("random");
  var statusEl = document.getElementById("status");
  var audioEl = document.getElementById("voice");

  if (params.get("kiosk") === "1") document.body.classList.add("kiosk");

  var lastMarkup = "";
  function draw() {
    var markup = Face.render(state);
    if (markup !== lastMarkup) {
      faceEl.innerHTML = markup;
      lastMarkup = markup;
    }
  }

  // Expression chips, one row that scrolls sideways.
  Face.EMOTIONS.forEach(function (e) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "chip";
    button.textContent = e.label;
    button.dataset.emotion = e.id;
    button.addEventListener("click", function () {
      chooseEmotion(e.id);
    });
    emotionsEl.appendChild(button);
  });

  function setEmotion(id) {
    state.emotion = id;
    emotionsEl.querySelectorAll("button").forEach(function (b) {
      var on = b.dataset.emotion === id;
      b.setAttribute("aria-pressed", String(on));
      if (on) scrollChipIntoView(b);
    });
    draw();
  }

  // A choice made with the chips or buttons: it wins over the message's own expressions.
  function chooseEmotion(id) {
    chosenEmotion = id;
    moodsOn = false;
    clearTimeout(holdTimer);
    setEmotion(id);
  }

  // Keep the chosen chip visible in its row without moving the page.
  function scrollChipIntoView(chip) {
    var row = emotionsEl;
    var offset = chip.getBoundingClientRect().left - row.getBoundingClientRect().left;
    var left = row.scrollLeft + offset - (row.clientWidth - chip.offsetWidth) / 2;
    row.scrollTo({ left: left, behavior: reduceMotion.matches ? "auto" : "smooth" });
  }

  function stepEmotion(step) {
    var ids = Face.EMOTIONS.map(function (e) { return e.id; });
    var i = ids.indexOf(state.emotion);
    chooseEmotion(ids[(i + step + ids.length) % ids.length]);
  }

  // The yellow cross moves through the expressions, the triangle picks one at random.
  document.querySelectorAll(".dpad [data-step]").forEach(function (b) {
    b.addEventListener("click", function () {
      stepEmotion(Number(b.dataset.step));
    });
  });
  randomEl.addEventListener("click", function () {
    var others = Face.EMOTIONS.filter(function (e) { return e.id !== state.emotion; });
    chooseEmotion(others[Math.floor(Math.random() * others.length)].id);
  });

  // Blinking runs by itself, so it stops while Reduce Motion is on.
  var blinkTimer = null;
  function scheduleBlink() {
    clearTimeout(blinkTimer);
    if (reduceMotion.matches) return;
    blinkTimer = setTimeout(function () {
      state.blink = true;
      draw();
      setTimeout(function () {
        state.blink = false;
        draw();
        scheduleBlink();
      }, 140);
    }, 2500 + Math.random() * 3500);
  }
  reduceMotion.addEventListener("change", scheduleBlink);

  function setStatus(text) {
    statusEl.textContent = text;
  }

  // The player: plays BMO's recorded message and moves the mouth along its track,
  // read against the audio's own clock so the two never drift apart.
  var track = (window.BMOVoiceVisemes && window.BMOVoiceVisemes.track) || [];
  var moods = window.BMOVoiceMoods || { track: [], holdAfterEndMs: 0 };
  var running = false;
  var frame = 0;
  var moodsOn = false; // the message drives the expression until someone picks one
  var holdTimer = null;

  function at(list, ms, fallback) {
    var current = fallback;
    for (var i = 0; i < list.length && list[i][0] <= ms; i++) current = list[i][1];
    return current;
  }

  // A quick blink hides the cut from one expression to the next.
  function switchMood(id) {
    if (id === state.emotion) return;
    setEmotion(id);
    if (reduceMotion.matches) return;
    state.blink = true;
    draw();
    setTimeout(function () {
      state.blink = false;
      draw();
    }, 110);
  }

  function tick() {
    if (!running) return;
    var ms = audioEl.currentTime * 1000;
    state.viseme = at(track, ms, "REST");
    if (moodsOn) switchMood(at(moods.track, ms, chosenEmotion));
    draw();
    frame = requestAnimationFrame(tick);
  }

  function play() {
    clearTimeout(holdTimer);
    if (moodsOn) setEmotion(chosenEmotion); // pressed again during the hold after the end
    moodsOn = moods.track.length > 0;
    audioEl.currentTime = 0;
    running = true;
    setPlaying(true);
    setStatus("");
    var started = audioEl.play();
    if (started && started.catch) {
      started.catch(function (e) {
        if (e && e.name === "AbortError") return;
        finish(false);
        setStatus("BMO's voice cannot play here.");
      });
    }
    frame = requestAnimationFrame(tick);
  }

  // At the end the last expression stays a moment, then the chosen one comes back;
  // Stop brings it back at once.
  function finish(hold) {
    running = false;
    cancelAnimationFrame(frame);
    state.viseme = "REST";
    draw();
    setPlaying(false);
    if (!moodsOn) return;
    holdTimer = setTimeout(function () {
      moodsOn = false;
      switchMood(chosenEmotion);
    }, hold ? moods.holdAfterEndMs : 0);
  }

  function stop() {
    audioEl.pause();
    finish(false);
  }

  audioEl.addEventListener("ended", function () {
    finish(true);
  });
  audioEl.addEventListener("error", function () {
    finish(false);
    setStatus("BMO's voice cannot play here.");
  });

  // The red button is Play; pressed while BMO talks, and then it stops him.
  function setPlaying(on) {
    playEl.setAttribute("aria-pressed", String(on));
    playEl.setAttribute("aria-label", on ? "Stop message" : "Play message");
    playLabelEl.textContent = on ? "Stop" : "Play";
  }
  playEl.addEventListener("click", function () {
    if (running) stop();
    else play();
  });

  var chosenEmotion = state.emotion;
  setEmotion(state.emotion);
  scheduleBlink();
})();
