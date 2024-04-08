// metronome.
// scheduling: every ~25 ms we peek at audio currentTime, and queue any
// beats that fall in the next 100 ms window. that way the timer jitter
// of setInterval does not affect the actual click timing, the audio
// clock does.

const BEAT_HZ = 880;   // accent (downbeat)
const SUB_HZ  = 660;   // off-beat
const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD = 0.1;

const bpmValue = document.getElementById("bpmValue");
const bpmSlider = document.getElementById("bpmSlider");
const meterSel = document.getElementById("meter");
const beatsEl = document.getElementById("beats");
const playBtn = document.getElementById("playBtn");

let audio = null;
let running = false;
let nextBeatTime = 0;
let beatIndex = 0;
let timerId = null;
let bpm = parseInt(bpmSlider.value, 10);
let meter = parseSig(meterSel.value);

function parseSig(sig) {
  const [n, d] = sig.split("/").map(Number);
  return { n, d };
}

function beatSeconds() {
  // for x/8 meters the click is per eighth, for x/4 per quarter.
  // so 6/8 at 120 clicks twice as fast as 3/4 at 120. that matches
  // sheet music convention better than the alternative.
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

function flashDot(idx) {
  const dots = beatsEl.children;
  for (const d of dots) d.classList.remove("on");
  const target = dots[idx];
  if (!target) return;
  target.classList.add("on");
  setTimeout(() => target.classList.remove("on"), 110);
}

function scheduler() {
  const ctx = ensureAudio();
  while (nextBeatTime < ctx.currentTime + SCHEDULE_AHEAD) {
    const accent = beatIndex === 0;
    click(nextBeatTime, accent);
    const delay = Math.max(0, (nextBeatTime - ctx.currentTime) * 1000);
    const idx = beatIndex;
    setTimeout(() => flashDot(idx), delay);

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
  meter = parseSig(meterSel.value);
  buildDots();
  if (running) {
    // restart on signature change so the downbeat is not desynced
    stop();
    start();
  }
});

buildDots();
bpmValue.textContent = bpm;
