// metronome.
// scheduling: every ~25 ms we peek at audio currentTime, and queue any
// beats that fall in the next 100 ms window. that way the timer jitter
// of setInterval does not affect the actual click timing, the audio
// clock does. trick is from chris wilson's 2013 article.

const BEAT_HZ = 880;   // accent (downbeat) tone
const SUB_HZ  = 660;   // off-beat tone
const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD = 0.1; // seconds

const bpmValue = document.getElementById("bpmValue");
const bpmSlider = document.getElementById("bpmSlider");
const meterSel = document.getElementById("meter");
const beatsEl = document.getElementById("beats");
const playBtn = document.getElementById("playBtn");
const tapBtn = document.getElementById("tapBtn");

let audio = null;
let running = false;
let nextBeatTime = 0;
let beatIndex = 0;
let timerId = null;
let bpm = parseInt(bpmSlider.value, 10);
let meter = parse(meterSel.value);

function parse(sig) {
  const [n, d] = sig.split("/").map(Number);
  return { n, d };
}

function beatSeconds() {
  // for x/8 meters the click is per eighth, for x/4 it is per quarter.
  // so a 6/8 at 120 bpm clicks twice as fast as 3/4 at 120. felt right.
  const denom = meter.d === 8 ? 2 : 1;
  return 60 / bpm / denom;
}

function ensureAudio() {
  if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
  if (audio.state === "suspended") audio.resume();
  return audio;
}

function click(time, accent) {
  const ctx = ensureAudio();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = accent ? BEAT_HZ : SUB_HZ;
  osc.type = "square";
  // short envelope, accent is louder
  const peak = accent ? 0.6 : 0.32;
  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(peak, time + 0.001);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.06);
  osc.connect(gain).connect(ctx.destination);
  osc.start(time);
  osc.stop(time + 0.08);
}

function buildDots() {
  beatsEl.innerHTML = "";
  for (let i = 0; i < meter.n; i++) {
    const d = document.createElement("div");
    d.className = "dot" + (i === 0 ? " down" : "");
    beatsEl.appendChild(d);
  }
}

function flashDot(idx, accent) {
  const dots = beatsEl.children;
  for (const d of dots) d.classList.remove("on");
  const target = dots[idx];
  if (!target) return;
  target.classList.add("on");
  // brief flash
  setTimeout(() => target.classList.remove("on"), 110);
}

function scheduler() {
  const ctx = ensureAudio();
  while (nextBeatTime < ctx.currentTime + SCHEDULE_AHEAD) {
    const accent = beatIndex === 0;
    click(nextBeatTime, accent);
    // schedule the visual flash to land roughly when the click sounds
    const delay = Math.max(0, (nextBeatTime - ctx.currentTime) * 1000);
    const idx = beatIndex;
    setTimeout(() => flashDot(idx, accent), delay);

    nextBeatTime += beatSeconds();
    beatIndex = (beatIndex + 1) % meter.n;
  }
}

function start() {
  const ctx = ensureAudio();
  running = true;
  beatIndex = 0;
  nextBeatTime = ctx.currentTime + 0.05;
  timerId = setInterval(scheduler, LOOKAHEAD_MS);
  playBtn.textContent = "stop";
  playBtn.classList.add("stop");
}

function stop() {
  running = false;
  clearInterval(timerId);
  timerId = null;
  for (const d of beatsEl.children) d.classList.remove("on");
  playBtn.textContent = "play";
  playBtn.classList.remove("stop");
}

playBtn.addEventListener("click", () => {
  if (running) stop(); else start();
});

bpmSlider.addEventListener("input", () => {
  bpm = parseInt(bpmSlider.value, 10);
  bpmValue.textContent = bpm;
});

meterSel.addEventListener("change", () => {
  meter = parse(meterSel.value);
  buildDots();
  if (running) {
    // restart cleanly on signature change so the downbeat is not desynced
    stop();
    start();
  }
});

// tap tempo. keep last few timestamps, average gaps, convert to bpm.
const taps = [];
const TAP_WINDOW_MS = 2000; // forget taps older than this
tapBtn.addEventListener("click", () => {
  const now = performance.now();
  // drop stale taps
  while (taps.length && now - taps[taps.length - 1] > TAP_WINDOW_MS) {
    taps.length = 0;
  }
  taps.push(now);
  if (taps.length > 5) taps.shift(); // keep last 5, gives 4 gaps

  if (taps.length >= 2) {
    const gaps = [];
    for (let i = 1; i < taps.length; i++) gaps.push(taps[i] - taps[i - 1]);
    const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    let next = Math.round(60000 / avg);
    if (next < 30) next = 30;
    if (next > 240) next = 240;
    bpm = next;
    bpmSlider.value = String(bpm);
    bpmValue.textContent = bpm;
  }
});

buildDots();
bpmValue.textContent = bpm;

// TODO: maybe add a subdivisions mode (eighths/triplets) later
