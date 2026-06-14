/* ============================================================
   WEBSYNTH — synth preset bank
   Matches the names shown in the design (Bank A). Each preset is
   a full subtractive-synth param set consumed by audio/synth.ts.
   ============================================================ */
import type { SynthPreset, OscParams, Waveform } from "../state/types";

function osc(wave: Waveform, octave = 0, detune = 0, level = 1): OscParams {
  return { wave, octave, detune, level };
}

function preset(
  id: string,
  name: string,
  category: string,
  partial: Partial<Omit<SynthPreset, "id" | "name" | "category">>,
): SynthPreset {
  const base: Omit<SynthPreset, "id" | "name" | "category"> = {
    oscA: osc("saw"),
    oscB: osc("sqr", -1, 8, 0.8),
    mix: 0.35,
    noise: 0.0,
    glideMs: 0,
    unison: 1,
    spread: 0.3,
    filter: { type: "LP", cutoff: 0.6, reso: 0.3, envAmt: 0.4, keyTrk: 0.3, drive: 0.2 },
    amp: { a: 0.02, d: 0.3, s: 0.6, r: 0.35 },
    lfo: { wave: "sine", sync: true, rate: 0.5, depth: 0.3, phase: 0, dest: "Cutoff" },
    fx: { drive: 0.1, reverb: 0.2, delay: 0.1, chorus: 0.2 },
  };
  return { id, name, category, ...base, ...partial } as SynthPreset;
}

export const PRESETS: SynthPreset[] = [
  preset("p_reese", "Deep Reese", "BASS", {
    oscA: osc("saw", -1, -8, 1),
    oscB: osc("saw", -1, 12, 0.9),
    mix: 0.5,
    unison: 4,
    spread: 0.4,
    filter: { type: "LP", cutoff: 0.42, reso: 0.5, envAmt: 0.4, keyTrk: 0.2, drive: 0.35 },
    amp: { a: 0.01, d: 0.4, s: 0.8, r: 0.3 },
    lfo: { wave: "sine", sync: true, rate: 0.35, depth: 0.45, phase: 0, dest: "Cutoff" },
    fx: { drive: 0.3, reverb: 0.12, delay: 0.05, chorus: 0.2 },
  }),
  preset("p_pluck", "Crystal Pluck", "PLUCK", {
    oscA: osc("saw", 0, 0, 1),
    oscB: osc("tri", 1, 6, 0.6),
    filter: { type: "LP", cutoff: 0.7, reso: 0.4, envAmt: 0.7, keyTrk: 0.4, drive: 0.15 },
    amp: { a: 0.005, d: 0.22, s: 0.1, r: 0.2 },
    fx: { drive: 0.05, reverb: 0.3, delay: 0.25, chorus: 0.25 },
  }),
  preset("p_pad", "Aurora Warm", "PAD", {
    oscA: osc("saw", 0, -6, 0.9),
    oscB: osc("saw", 0, 6, 0.9),
    unison: 6,
    spread: 0.6,
    filter: { type: "LP", cutoff: 0.55, reso: 0.2, envAmt: 0.3, keyTrk: 0.3, drive: 0.1 },
    amp: { a: 0.5, d: 0.6, s: 0.8, r: 0.7 },
    fx: { drive: 0.05, reverb: 0.5, delay: 0.2, chorus: 0.4 },
  }),
  preset("p_arp", "Neon Arp 16", "ARP", {
    oscA: osc("sqr", 0, 0, 1),
    oscB: osc("saw", 1, -4, 0.5),
    filter: { type: "LP", cutoff: 0.65, reso: 0.45, envAmt: 0.6, keyTrk: 0.5, drive: 0.2 },
    amp: { a: 0.005, d: 0.18, s: 0.2, r: 0.15 },
    fx: { drive: 0.1, reverb: 0.25, delay: 0.35, chorus: 0.2 },
  }),
  preset("p_keys", "Hollow Keys", "KEYS", {
    oscA: osc("tri", 0, 0, 1),
    oscB: osc("sine", 1, 4, 0.5),
    filter: { type: "LP", cutoff: 0.6, reso: 0.15, envAmt: 0.3, keyTrk: 0.4, drive: 0.05 },
    amp: { a: 0.01, d: 0.5, s: 0.4, r: 0.4 },
    fx: { drive: 0.02, reverb: 0.4, delay: 0.2, chorus: 0.3 },
  }),
  preset("p_lead", "Vapor Lead", "LEAD", {
    oscA: osc("saw", 0, 0, 1),
    oscB: osc("sqr", 0, 10, 0.7),
    unison: 3,
    glideMs: 60,
    filter: { type: "LP", cutoff: 0.72, reso: 0.5, envAmt: 0.5, keyTrk: 0.5, drive: 0.25 },
    amp: { a: 0.02, d: 0.3, s: 0.7, r: 0.3 },
    fx: { drive: 0.15, reverb: 0.3, delay: 0.4, chorus: 0.3 },
  }),
  preset("p_subsine", "Sub Sine", "BASS", {
    oscA: osc("sine", -1, 0, 1),
    oscB: osc("sine", -2, 0, 0.4),
    mix: 0.2,
    filter: { type: "LP", cutoff: 0.35, reso: 0.1, envAmt: 0.2, keyTrk: 0.1, drive: 0.1 },
    amp: { a: 0.01, d: 0.3, s: 0.9, r: 0.25 },
    fx: { drive: 0.05, reverb: 0.05, delay: 0.0, chorus: 0.0 },
  }),
  preset("p_bells", "Glass Bells", "BELL", {
    oscA: osc("sine", 1, 0, 1),
    oscB: osc("sine", 2, 7, 0.5),
    filter: { type: "HP", cutoff: 0.5, reso: 0.2, envAmt: 0.4, keyTrk: 0.6, drive: 0.05 },
    amp: { a: 0.005, d: 0.6, s: 0.1, r: 0.6 },
    fx: { drive: 0.02, reverb: 0.55, delay: 0.3, chorus: 0.2 },
  }),
];

export const PRESETS_BY_ID: Record<string, SynthPreset> = Object.fromEntries(
  PRESETS.map((p) => [p.id, p]),
);
