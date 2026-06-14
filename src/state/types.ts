/* ============================================================
   WEBSYNTH — shared project data model
   The single source of truth that all six views read from.
   (The original prototype had hardcoded per-view data; this
   unifies it.)
   ============================================================ */

export type ViewId = "seq" | "synth" | "roll" | "beat" | "set";

export type Waveform = "sine" | "tri" | "saw" | "sqr";
export type FilterType = "LP" | "BP" | "HP" | "NOTCH";
export type LfoDest = "Cutoff" | "Pitch" | "Amp" | "Pan";
export type InstrumentType = "synth" | "drum";

/** A drum voice kind maps to a synthesized drum generator in audio/drums.ts */
export type DrumKind = "kick" | "snare" | "clap" | "hatClosed" | "hatOpen" | "perc";

export interface OscParams {
  wave: Waveform;
  octave: number; // -2..2 (semitone offset = octave*12)
  detune: number; // cents, -50..50
  level: number; // 0..1
}

export interface SynthPreset {
  id: string;
  name: string;
  category: string; // BASS / PLUCK / PAD ...
  oscA: OscParams;
  oscB: OscParams;
  mix: number; // 0..1 A<->B blend
  noise: number; // 0..1
  glideMs: number;
  unison: number; // 1..8 voices
  spread: number; // 0..1
  filter: {
    type: FilterType;
    cutoff: number; // 0..1 (mapped to Hz)
    reso: number; // 0..1
    envAmt: number; // -1..1
    keyTrk: number; // 0..1
    drive: number; // 0..1
  };
  amp: { a: number; d: number; s: number; r: number }; // each 0..1
  lfo: {
    wave: Waveform;
    sync: boolean;
    rate: number; // 0..1
    depth: number; // 0..1
    phase: number; // 0..1
    dest: LfoDest;
  };
  fx: { drive: number; reverb: number; delay: number; chorus: number }; // each 0..1
}

/** A single note in a synth track's melody. start/length are in steps. */
export interface Note {
  id: string;
  pitch: string; // e.g. "C4"
  start: number; // step index
  length: number; // in steps
  velocity: number; // 0..1
}

/** One drum voice within a kit track. */
export interface DrumLane {
  id: string;
  kind: DrumKind; // generator in audio/drums.ts
  name: string; // "Kick"
  abbr: string; // "BD" (808 view)
  color: string;
  mute: boolean;
  params: { tone: number; decay: number; level: number }; // 808 knobs, 0..1
  steps: number[]; // length = patternLen, 0/1
  velocities: number[]; // per-step 0..1 (pads view)
}

export type TrackContent =
  | { type: "synth"; presetId: string; notes: Note[] }
  | { type: "drum"; lanes: DrumLane[]; editor: "808" | "pads"; selectedLane: string };

export interface Track {
  id: string;
  name: string;
  color: string; // css var or color
  volumeDb: number; // -24..+6
  pan: number; // -50..50
  mute: boolean;
  solo: boolean;
  meterLevel: number; // 0..1 transient, written by the audio engine
  content: TrackContent;
}

export type SignatureId = "4/4" | "3/4" | "6/8";

export interface Transport {
  playing: boolean;
  recording: boolean;
  loop: boolean;
  bpm: number;
  swing: number; // 0..1
  signature: SignatureId;
  metronome: boolean;
}

export interface Master {
  masterDb: number; // -24..+6
  reverb: number; // 0..1
  delay: number; // 0..1
  drive: number; // 0..1
  width: number; // 0..1 -> 0..200%
}

export type PatternBankId = "A" | "B" | "C" | "D";

export interface Settings {
  key: string; // C, C#, ...
  scaleType: "Major" | "Minor";
  tuningHz: 432 | 440 | 444;
  scaleLock: boolean;
  patternLen: 16 | 32 | 64;
  accentColor: AccentId;
  sampleRate: "44.1k" | "48 kHz" | "96k";
  bufferSize: "128" | "256" | "512";
  countIn: "Off" | "1 bar" | "2 bars";
  globalQuantize: string; // "1/16"
  limiterOn: boolean;
  dithering: boolean;
}

export type AccentId = "cyan" | "violet" | "mint" | "amber" | "pink";
