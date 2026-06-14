/* ============================================================
   WEBSYNTH — subtractive synth instrument (Tone.js)
   A PolySynth(MonoSynth) per voice + a post filter the LFO can
   modulate. OSC B richness is approximated with a fat oscillator
   (unison/spread); OSC A drives the core timbre.
   ============================================================ */
import * as Tone from "tone";
import type { SynthPreset, Waveform } from "../state/types";

function baseWave(w: Waveform): "sine" | "triangle" | "sawtooth" | "square" {
  switch (w) {
    case "sine": return "sine";
    case "tri": return "triangle";
    case "saw": return "sawtooth";
    case "sqr": return "square";
  }
}

/** 0..1 -> ~60Hz..15kHz */
export function cutoffHz(v: number): number {
  return 60 * Math.pow(2, v * 8);
}
function adsrSeconds(p: SynthPreset["amp"]) {
  return {
    attack: 0.001 + p.a * 1.5,
    decay: 0.01 + p.d * 1.2,
    sustain: p.s,
    release: 0.01 + p.r * 2.2,
  };
}
const FILTER_TYPE: Record<string, BiquadFilterType> = {
  LP: "lowpass", BP: "bandpass", HP: "highpass", NOTCH: "notch",
};

export class SynthInstrument {
  readonly output: Tone.Filter; // post filter = output node
  private poly: Tone.PolySynth;
  private lfo: Tone.LFO;
  private preset: SynthPreset;

  constructor(preset: SynthPreset) {
    this.preset = preset;
    const fat = preset.unison > 1;
    const wave = (fat ? "fat" : "") + baseWave(preset.oscA.wave);

    this.poly = new Tone.PolySynth(Tone.MonoSynth);
    this.poly.maxPolyphony = 32;

    this.output = new Tone.Filter({
      type: FILTER_TYPE[preset.filter.type],
      frequency: cutoffHz(preset.filter.cutoff),
      Q: preset.filter.reso * 18,
    });

    this.poly.connect(this.output);

    this.lfo = new Tone.LFO({ frequency: 0.1 + preset.lfo.rate * 8, min: 0, max: 1 }).start();

    this.applyVoice(wave);
    this.applyLfo();
  }

  private applyVoice(wave: string) {
    const p = this.preset;
    // Tone's oscillator-options union is awkward to satisfy statically; the
    // shape below is valid at runtime for MonoSynth voices.
    const config: Record<string, unknown> = {
      detune: p.oscA.detune,
      portamento: p.glideMs / 1000,
      oscillator: {
        type: wave,
        ...(p.unison > 1 ? { count: Math.round(p.unison), spread: Math.round(p.spread * 60) } : {}),
      },
      envelope: adsrSeconds(p.amp),
      filter: { type: FILTER_TYPE[p.filter.type], Q: p.filter.reso * 12 },
      filterEnvelope: {
        attack: 0.005,
        decay: 0.2,
        sustain: 0.4,
        release: 0.6,
        baseFrequency: cutoffHz(p.filter.cutoff) * 0.6,
        octaves: 1 + p.filter.envAmt * 4,
      },
    };
    this.poly.set(config as Parameters<Tone.PolySynth["set"]>[0]);
  }

  private applyLfo() {
    const p = this.preset.lfo;
    this.lfo.disconnect();
    this.lfo.frequency.value = 0.1 + p.rate * 8;
    const base = cutoffHz(this.preset.filter.cutoff);
    // phase 1: route to post-filter cutoff (Cutoff/Pitch) — others scale around base
    this.lfo.min = Math.max(40, base * (1 - p.depth * 0.8));
    this.lfo.max = Math.min(18000, base * (1 + p.depth * 1.5));
    if (p.depth > 0.001) this.lfo.connect(this.output.frequency);
  }

  update(preset: SynthPreset) {
    this.preset = preset;
    const fat = preset.unison > 1;
    const wave = (fat ? "fat" : "") + baseWave(preset.oscA.wave);
    this.output.type = FILTER_TYPE[preset.filter.type];
    this.output.frequency.value = cutoffHz(preset.filter.cutoff);
    this.output.Q.value = preset.filter.reso * 18;
    this.applyVoice(wave);
    this.applyLfo();
  }

  triggerAttackRelease(note: string, dur: Tone.Unit.Time, time?: number, vel = 0.9) {
    this.poly.triggerAttackRelease(note, dur, time, vel);
  }
  triggerAttack(note: string, time?: number, vel = 0.9) {
    this.poly.triggerAttack(note, time, vel);
  }
  triggerRelease(note: string, time?: number) {
    this.poly.triggerRelease(note, time);
  }

  dispose() {
    this.lfo.dispose();
    this.poly.dispose();
    this.output.dispose();
  }
}
