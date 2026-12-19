// Run with: node --test face/lipsync.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const { wordToVisemes, buildTimeline, visemeAt, wordStart } = require("./lipsync.js");

const shapes = (word, lang) => wordToVisemes(word, lang).map((f) => f.v).join(" ");

test("vowels and plain consonants", () => {
  assert.equal(shapes("pane"), "MBP A L E");
  assert.equal(shapes("vino"), "FV I L O");
});

test("soft and hard c / g", () => {
  assert.equal(shapes("ciao"), "S A O");
  assert.equal(shapes("cena"), "S E L A");
  assert.equal(shapes("casa"), "K A S A");
  assert.equal(shapes("chiesa"), "K I E S A");
  assert.equal(shapes("gelato"), "S E L A L O");
  assert.equal(shapes("giallo"), "S A L O");
  assert.equal(shapes("ghiro"), "K I L O");
});

test("gn, gli, sc", () => {
  assert.equal(shapes("gnomo"), "L O MBP O");
  assert.equal(shapes("famiglia"), "FV A MBP I L A");
  assert.equal(shapes("gli"), "L I");
  assert.equal(shapes("scena"), "S E L A");
  assert.equal(shapes("sciare"), "S A L E");
});

test("h is silent and accents are ignored", () => {
  assert.equal(shapes("ho"), "O");
  assert.equal(shapes("perché"), "MBP E L K E");
});

test("double consonants are one longer sound", () => {
  const single = wordToVisemes("pala");
  const double = wordToVisemes("palla");
  assert.equal(double.map((f) => f.v).join(" "), "MBP A L A");
  assert.ok(double[2].ms > single[2].ms);
});

test("timeline: pauses, word starts and lookup", () => {
  const tl = buildTimeline("Ciao, Anya!", 1);
  assert.equal(tl.words.length, 2);
  assert.equal(tl.words[0].charIndex, 0);
  assert.equal(tl.words[1].charIndex, 6);
  assert.equal(visemeAt(tl, 0), "S");
  assert.equal(visemeAt(tl, tl.total + 100), "REST");
  assert.equal(wordStart(tl, 6), tl.words[1].start);
  assert.equal(wordStart(tl, 3), null);
});

test("a faster voice gives a shorter timeline", () => {
  const slow = buildTimeline("Buon Natale", 1).total;
  const fast = buildTimeline("Buon Natale", 2).total;
  assert.ok(Math.abs(fast - slow / 2) < 1e-6);
});

test("english: common words and letter groups", () => {
  assert.equal(shapes("I", "en"), "A I");
  assert.equal(shapes("happy", "en"), "K A MBP I");
  assert.equal(shapes("birthday", "en"), "MBP I L E I");
  assert.equal(shapes("make", "en"), "MBP E I K");
  assert.equal(shapes("time", "en"), "L A I MBP");
  assert.equal(shapes("night", "en"), "L A I L");
  assert.equal(shapes("city", "en"), "S I L I");
  assert.equal(shapes("know", "en"), "L O U");
  assert.equal(shapes("together", "en"), "L O K E L E L");
  assert.equal(shapes("yes", "en-US"), "I E S");
  assert.equal(shapes("page", "en"), "MBP E I S");
});

test("the timeline follows the language", () => {
  const en = buildTimeline("Happy birthday", 1, "en").frames.map((f) => f.v);
  assert.equal(en[0], "K");
  const it = buildTimeline("Happy birthday", 1, "it").frames.map((f) => f.v);
  assert.equal(it[0], "A"); // Italian: the h is silent
});
