# Stringfield

[Play the instrument](https://jamesarslan.com/fun/stringfield/) · [Source](https://github.com/jamesarslan/stringfield)

A ten-string zither workshop in your browser. Build an instrument from a choice of woods and strings, tune it by ear, and turn a few plucked notes into a four-bar composition. The sound comes from a numerical model. The illustrated soundboard, brass fittings and floral rose are drawn locally with Canvas.

![Stringfield with its maple soundboard and four-bar loop](docs/preview.webp)

## Play a first piece

1. Drag from left to right across the soundboard. Pluck near either bridge for a brighter attack. Use several fingers to strike a chord on a touch screen.
2. Select **Play** to hear the accompaniment, then **Record** to add a pass. Recording ends after one cycle. Press Record again to stop sooner. Repeat to overdub or use Undo to remove the last take.
3. In **Compose**, choose a pattern and enter a seed. Try **New phrase** to hear another arrangement. Turn the accompaniment off to hear your own notes alone.
4. Save the instrument to your Library. **Export WAV** makes a stereo loop with the current tuning, tempo, notes and accompaniment.

| Control | Action |
| --- | --- |
| Q W E R T Y U I O P | Pluck the corresponding string |
| Shift + string | Brighter, firmer pluck |
| Space | Damp ringing strings |
| Enter | Play or pause the loop |
| Tuning arrows | Raise or lower a string by one semitone |
| Knobs | Drag up or right to increase, down or left to decrease. Arrow keys also work. |

Global shortcuts yield to form fields and focused buttons. Sound starts after a user gesture in a browser with Web Audio. Reduced-motion mode keeps the highlights and suppresses the oscillating string shapes.

## Build and compose

**Build** changes the wood, string damping, sustain, body resonance and reflected sound. The six starting instruments keep your recorded notes when switched. **Tune** applies one of nine scales to the whole instrument. Individual pitches can then be tuned independently from C2 to C7. A note remembers the string you struck, so changing the tuning revoices the whole piece.

Each bar of accompaniment ranks possible chord roots against the notes you recorded. The selected pattern distributes the chord tones, avoids occupied beats and leaves rests according to the density control. The seed fixes the variations. Turning off snap preserves live timing. A recording holds up to 512 notes across all takes. The undo stack covers up to 16 takes in the active session.

**Library** stores named projects in this browser’s local storage. Download a JSON project for backup or to move between devices. The app also keeps a working copy locally. Clearing site data removes those local copies. Audio synthesis, composition and export run on the device. No account, microphone access, analytics or remote audio files are required.

## Sound model

- A pluck excites a delayed feedback loop with triangular displacement and seeded pick noise. A low-pass reflection filter and a fractional-delay all-pass set the tone and pitch.
- The soundboard adds three damped resonances. The room control mixes two short feedback reflections. Woods and string materials are designed timbres, not measured samples.
- The display draws five modes at a slowed rate so individual vibrations are visible. The sound engine runs independently at the audio device’s sample rate.
- Web Audio schedules playback against its own clock. Up to 36 voices can ring simultaneously. The offline renderer mixes the same plucks at 44.1 kHz, folds decays into the following cycle and peak-limits the 16-bit stereo WAV. The monitor volume and live compressor do not change the file.

## Run locally

With Node.js 24 and npm installed, run the following from the repository root.

```sh
npm ci
npm test
npm run dev -- --host 127.0.0.1 --port 8520
```

Open [the development server](http://127.0.0.1:8520/). Use `npm run build` to type-check and create `dist/`. The assets have relative URLs, so the complete directory also works at a subpath on a static host.

## Self-host

```sh
docker compose up -d --build
```

Visit [Stringfield on localhost](http://127.0.0.1:8320/). The container builds the static site and serves it with Rust on the loopback binding in `compose.yaml`. It has no application database. Use `docker compose down` to stop the service. Run `cargo test --locked` to test the host.

## License

MITNC-1.0 © James Arslan. [Third-party notices](public/licenses.txt) cover the bundled Fraunces, DM Sans, IBM Plex Mono and Lucide assets.
