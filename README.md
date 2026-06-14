# WebSynth

A neon/futuristic web DAW — React + TypeScript + Vite, with a real Web Audio
engine (Tone.js). Recreated from a Claude Design mockup.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # typecheck + production build
```

Audio starts on the first user gesture (Play, or pressing a key), per browser
autoplay policy.

## Architecture

- `src/state/` — `projectStore` (zustand) is the single source of truth: tracks,
  presets, transport, master, settings. `meterStore` holds audio-rate transient
  values (playhead, meters) so 60fps writes don't re-render the whole tree.
- `src/audio/` — `engine.ts` owns the Tone.Transport scheduler + master FX chain
  + per-track channels/instruments; `synth.ts` (subtractive voice), `drums.ts`
  (synthesized drum voices), `presets.ts` (preset bank). `useAudioSync` bridges
  store → engine.
- `src/components/` — interactive primitives ported from the design (Knob, Fader,
  StepRow, Pad, ADSRGraph, Keyboard, live Scope/Spectrum, meters).
- `src/views/` — `SeqView`, `SynthView`, `SettingsView` (phase 1).
- `src/shell/` — `NavRail`, `Transport`.

## Status

**Phase 1 (done):** foundation + Seq (Channel Rack), Synth, Setup wired to sound.
Play the step sequencer, edit synth presets live, play the keyboard, watch live
scope/spectrum/VU, change tempo + master, switch accent theme.

**Phase 2 (next):** 808 Rhythm Composer, Piano Roll (editable), Drum Pads —
plus consolidating the 808/Pads shared drum source. Targets iPad + desktop.
