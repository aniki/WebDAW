/* ============================================================
   WEBSYNTH — synthesized drum voices (Tone.js)
   Phase-1 set covers the Seq drum lanes (kick/clap/hat/perc);
   snare/hatOpen included for reuse by the 808 view later.
   ============================================================ */
import * as Tone from "tone";
import type { DrumKind } from "../state/types";

export interface DrumVoice {
  output: Tone.ToneAudioNode;
  trigger: (time: number, vel?: number) => void;
  dispose: () => void;
}

export function createDrumVoice(kind: DrumKind): DrumVoice {
  switch (kind) {
    case "kick": {
      const s = new Tone.MembraneSynth({
        pitchDecay: 0.04,
        octaves: 6,
        envelope: { attack: 0.001, decay: 0.4, sustain: 0.0, release: 0.2 },
      });
      return {
        output: s,
        trigger: (t, v = 1) => s.triggerAttackRelease("C1", "8n", t, v),
        dispose: () => s.dispose(),
      };
    }
    case "snare": {
      const noise = new Tone.NoiseSynth({
        noise: { type: "white" },
        envelope: { attack: 0.001, decay: 0.18, sustain: 0 },
      });
      const filt = new Tone.Filter(1800, "highpass");
      noise.connect(filt);
      return {
        output: filt,
        trigger: (t, v = 1) => noise.triggerAttackRelease("16n", t, v),
        dispose: () => { noise.dispose(); filt.dispose(); },
      };
    }
    case "clap": {
      const noise = new Tone.NoiseSynth({
        noise: { type: "pink" },
        envelope: { attack: 0.002, decay: 0.14, sustain: 0 },
      });
      const filt = new Tone.Filter({ type: "bandpass", frequency: 1200, Q: 1.2 });
      noise.connect(filt);
      return {
        output: filt,
        trigger: (t, v = 1) => noise.triggerAttackRelease("16n", t, v),
        dispose: () => { noise.dispose(); filt.dispose(); },
      };
    }
    case "hatClosed": {
      const noise = new Tone.NoiseSynth({
        noise: { type: "white" },
        envelope: { attack: 0.001, decay: 0.04, sustain: 0 },
      });
      const filt = new Tone.Filter(7000, "highpass");
      noise.connect(filt);
      return {
        output: filt,
        trigger: (t, v = 1) => noise.triggerAttackRelease("32n", t, v),
        dispose: () => { noise.dispose(); filt.dispose(); },
      };
    }
    case "hatOpen": {
      const noise = new Tone.NoiseSynth({
        noise: { type: "white" },
        envelope: { attack: 0.001, decay: 0.3, sustain: 0 },
      });
      const filt = new Tone.Filter(7000, "highpass");
      noise.connect(filt);
      return {
        output: filt,
        trigger: (t, v = 1) => noise.triggerAttackRelease("8n", t, v),
        dispose: () => { noise.dispose(); filt.dispose(); },
      };
    }
    case "perc":
    default: {
      const s = new Tone.MetalSynth({
        envelope: { attack: 0.001, decay: 0.12, release: 0.1 },
        harmonicity: 5.1,
        modulationIndex: 16,
        resonance: 3000,
        octaves: 1.2,
      });
      return {
        output: s,
        trigger: (t, v = 1) => s.triggerAttackRelease("C5", "16n", t, v),
        dispose: () => s.dispose(),
      };
    }
  }
}
