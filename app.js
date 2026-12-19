// Wires the face, BMO's buttons and the speech + lip sync player.
(function () {
  "use strict";

  var Face = window.BMOFace;
  var LipSync = window.BMOLipSync;
  var synth = window.speechSynthesis || null;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  var params = new URLSearchParams(window.location.search);
  var state = {
    emotion: Face.EMOTIONS.some(function (e) { return e.id === params.get("emotion"); }) ? params.get("emotion") : "superHappy",
    viseme: params.get("viseme") || "REST", // ?viseme=O shows one mouth shape, for checking
    blink: false,
  };

  var faceEl = document.getElementById("face");
  var emotionsEl = document.getElementById("emotions");
  var textEl = document.getElementById("text");
  var editEl = document.getElementById("edit");
  var editorEl = document.getElementById("editor");
  var playEl = document.getElementById("play");
  var playLabelEl = document.getElementById("play-label");
  var sheetPlayEl = document.getElementById("sheet-play");
  var randomEl = document.getElementById("random");
  var voiceEl = document.getElementById("voice");
  var bmoVoiceEl = document.getElementById("bmo-voice");
  var statusEl = document.getElementById("status");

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
      setEmotion(e.id);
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
    setEmotion(ids[(i + step + ids.length) % ids.length]);
  }

  // The yellow cross moves through the expressions, the triangle picks one at random.
  document.querySelectorAll(".dpad [data-step]").forEach(function (b) {
    b.addEventListener("click", function () {
      stepEmotion(Number(b.dataset.step));
    });
  });
  randomEl.addEventListener("click", function () {
    var others = Face.EMOTIONS.filter(function (e) { return e.id !== state.emotion; });
    setEmotion(others[Math.floor(Math.random() * others.length)].id);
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

  // Voices: English ones only (British first), or every voice if there is none.
  // Default: a British male voice, Chrome's or Safari's.
  var DEFAULT_VOICES = ["Google UK English Male", "Daniel", "Arthur"];
  function loadVoices() {
    if (!synth) return;
    var voices = synth.getVoices();
    var english = voices.filter(function (v) { return /^en\b/i.test(v.lang); });
    english.sort(function (a, b) {
      return (/^en-GB/i.test(b.lang) ? 1 : 0) - (/^en-GB/i.test(a.lang) ? 1 : 0);
    });
    var list = english.length ? english : voices;
    var previous = voiceEl.value;
    voiceEl.innerHTML = "";
    list.forEach(function (v) {
      var option = document.createElement("option");
      option.value = v.name;
      option.textContent = v.name + " (" + v.lang + ")";
      voiceEl.appendChild(option);
    });
    var preferred = null;
    DEFAULT_VOICES.some(function (name) {
      preferred = list.find(function (v) { return v.name === name && /^en-GB/i.test(v.lang); }) || null;
      return preferred;
    });
    if (previous) voiceEl.value = previous;
    else if (preferred) voiceEl.value = preferred.name;
    if (!english.length && voices.length) {
      setStatus("No English voice found: using what this browser has.");
    }
  }
  if (synth) {
    loadVoices();
    synth.addEventListener("voiceschanged", loadVoices);
  } else {
    voiceEl.disabled = true;
    setStatus("This browser cannot speak: BMO will only move its mouth.");
  }

  function setStatus(text) {
    statusEl.textContent = text;
  }

  // The player: speaks the text and moves the mouth along the timeline.
  var timeline = null;
  var t0 = 0;
  var running = false;
  var started = false;
  var silent = false;
  var frame = 0;
  var startTimer = null;

  function startClock() {
    if (started) return;
    started = true;
    t0 = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function tick(now) {
    if (!running) return;
    var elapsed = now - t0;
    state.viseme = LipSync.visemeAt(timeline, elapsed);
    draw();
    // Silent playback ends with the timeline; spoken playback ends with the voice,
    // with a safety stop in case the voice never reports its end.
    if ((silent && elapsed > timeline.total) || elapsed > timeline.total * 2 + 3000) {
      finish();
      return;
    }
    frame = requestAnimationFrame(tick);
  }

  function play() {
    var text = textEl.value.trim();
    if (!text) {
      setStatus("Write something for BMO to say.");
      openEditor();
      return;
    }
    stop();
    var bmoVoice = bmoVoiceEl.checked;
    var rate = bmoVoice ? 1.05 : 1;
    var voice = synth ? synth.getVoices().find(function (v) { return v.name === voiceEl.value; }) : null;
    var lang = voice ? voice.lang : "en-US";
    timeline = LipSync.buildTimeline(text, rate, lang);
    running = true;
    started = false;
    silent = !synth;
    setPlaying(true);
    setStatus("BMO is talking…");

    if (silent) {
      startClock();
      return;
    }

    var utterance = new SpeechSynthesisUtterance(text);
    if (voice) utterance.voice = voice;
    utterance.lang = lang;
    utterance.rate = rate;
    utterance.pitch = bmoVoice ? 1.7 : 1;
    utterance.addEventListener("start", startClock);
    utterance.addEventListener("boundary", function (e) {
      if (!running || (e.name && e.name !== "word")) return;
      var planned = LipSync.wordStart(timeline, e.charIndex);
      if (planned !== null) t0 = performance.now() - planned;
    });
    utterance.addEventListener("end", finish);
    utterance.addEventListener("error", function (e) {
      if (e.error === "interrupted" || e.error === "canceled") return;
      setStatus("The voice does not work here: BMO will only move its mouth.");
      silent = true;
      startClock();
    });
    synth.speak(utterance);

    // Some voices never fire "start": animate without them.
    startTimer = setTimeout(function () {
      if (running && !started) {
        silent = true;
        setStatus("No sound from the voice: BMO will only move its mouth.");
        startClock();
      }
    }, 1500);
  }

  function finish() {
    if (!running) return;
    running = false;
    cancelAnimationFrame(frame);
    clearTimeout(startTimer);
    state.viseme = "REST";
    draw();
    setPlaying(false);
    if (statusEl.textContent === "BMO is talking…") setStatus("");
  }

  function stop() {
    if (synth) synth.cancel();
    finish();
  }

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

  // The green button opens the message and voice settings.
  function openEditor() {
    if (!editorEl.open) editorEl.showModal();
    textEl.focus();
  }
  editEl.addEventListener("click", openEditor);
  sheetPlayEl.addEventListener("click", function () {
    editorEl.close();
    play();
  });
  textEl.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      editorEl.close();
      play();
    }
  });

  setEmotion(state.emotion);
  scheduleBlink();
})();
