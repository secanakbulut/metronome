# metronome

![](docs/screenshot.png)

A browser metronome. Slider for bpm, picker for time signature, tap a button to set tempo. The downbeat is louder and a bit higher in pitch so you can hear where the bar starts.

I built it because every online metronome I tried was either covered in ads or stuttered when the tab was backgrounded. Web Audio scheduling fixes the stutter, and I had no ads to add.

## Running it

No build, no deps. Open the html file.

```
git clone https://github.com/secanakbulut/metronome.git
cd metronome
open index.html
```

Click play once first, browsers need a user gesture before audio starts.

## What it does

- bpm from 30 to 240 via slider
- 2/4, 3/4, 4/4, 6/8, 7/8 time signatures
- tap tempo (tap four or more times, it averages the last few intervals)
- visible beat dots that flash on each click
- accent on beat 1 (higher pitch, louder)

For 6/8 and 7/8 the click runs on the eighth, not the quarter. So 6/8 at 120 bpm clicks twice as fast as 3/4 at 120. That matched what I expected from sheet music more than the alternative.

## Tap tempo

Each tap is a `performance.now()` timestamp. I keep the last five, take the four gaps between them, average those gaps in milliseconds, then:

```
bpm = round(60000 / avg_ms)
```

Clamped to 30..240. Taps older than two seconds get forgotten so you can start a new tap without it averaging across an old session.

## Scheduling

setInterval is too jittery to drive audio directly. The pattern here is the standard one: a JS timer fires every 25 ms and schedules any beats that fall in the next 100 ms window using the Web Audio clock. The audio system handles the precise timing, the timer just keeps the queue topped up.

```js
while (nextBeatTime < ctx.currentTime + 0.1) {
  click(nextBeatTime, beatIndex === 0);
  nextBeatTime += 60 / bpm;
  beatIndex = (beatIndex + 1) % meter.n;
}
```

The visual flashes are scheduled with a regular setTimeout offset to roughly when the audio fires. They will drift a millisecond or two but the eye does not catch it.

## Files

- `index.html` markup
- `style.css` styling, dark panel
- `app.js` scheduler, tap tempo, signature handling

## License

PolyForm Noncommercial 1.0.0. Free for personal and non-commercial use.
