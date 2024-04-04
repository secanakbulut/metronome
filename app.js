// metronome v0. simple click loop using web audio.
// scheduling pattern: setInterval wakes us up, we look at the audio
// clock and queue any beats that fall in a small lookahead window.
// the audio clock does the precise timing, not the timer.

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD = 0.1;

const bpmValue = document.getElementById("bpmValue");
const bpmSlider = document.getElementById("bpmSlider");
const playBtn = document.getElementById("playBtn");

let audio = null;
let running = false;
let nextBeatTime = 0;
let timerId = null;
let bpm = parseInt(bpmSlider.value, 10);

function ensureAudio() {
  if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
  if (audio.state === "suspended") audio.resume();
  return audio;
}

function click(time) {
  const ctx = ensureAudio();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = 800;
  osc.type = "square";
  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(0.35, time + 0.001);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
  osc.connect(gain).connect(ctx.destination);
  osc.start(time);
  osc.stop(time + 0.07);
}

function scheduler() {
  const ctx = ensureAudio();
  const interval = 60 / bpm;
  while (nextBeatTime < ctx.currentTime + SCHEDULE_AHEAD) {
    click(nextBeatTime);
    nextBeatTime += interval;
  }
}

function start() {
  const ctx = ensureAudio();
  running = true;
  nextBeatTime = ctx.currentTime + 0.05;
  timerId = setInterval(scheduler, LOOKAHEAD_MS);
  playBtn.textContent = "stop";
  playBtn.classList.add("stop");
}

function stop() {
  running = false;
  clearInterval(timerId);
  timerId = null;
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

bpmValue.textContent = bpm;
