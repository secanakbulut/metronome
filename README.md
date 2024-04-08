# metronome

A small browser metronome. Vanilla JS, Web Audio API, no deps. Built because the online ones I tried kept stuttering when the tab was backgrounded.

## Run it

```
git clone https://github.com/secanakbulut/metronome.git
cd metronome
open index.html
```

Browsers need a user gesture before audio plays, so click play once first.

## What it does

- bpm 30 to 240 via slider
- 2/4, 3/4, 4/4, 6/8, 7/8 time signatures
- a row of dots that flash with each beat
- accent on beat 1: louder, higher pitch

For 6/8 and 7/8 the click runs on the eighth, not the quarter. So 6/8 at 120 bpm clicks twice as fast as 3/4 at 120. That matched what I expected from sheet music more than the alternative.

## Scheduling

setInterval is too jittery for audio. The pattern here is the standard one: a JS timer fires every 25 ms and schedules any beats falling in the next 100 ms window using the Web Audio clock. The audio system handles the precise timing, the timer just keeps the queue fed.

## License

PolyForm Noncommercial 1.0.0.
