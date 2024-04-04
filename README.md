# metronome

A small browser metronome. Vanilla JS, Web Audio API, no deps. Built because the online ones I tried kept stuttering when the tab was backgrounded.

## Run it

```
git clone https://github.com/secanakbulut/metronome.git
cd metronome
open index.html
```

Browsers need a click before audio starts, so hit play once first.

## Notes

The click loop uses the standard Web Audio scheduling trick: a JS timer (every 25 ms) tops up a queue of beats scheduled against `audioContext.currentTime`. setInterval is too jittery to drive a metronome directly, the audio clock is not.

## License

PolyForm Noncommercial 1.0.0.
