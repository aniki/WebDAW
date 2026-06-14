/* ============================================================
   WEBSYNTH — audio engine (Tone.js)
   Owns the master FX chain, per-track channels + instruments,
   the 16-step scheduler, meters/analysers, and keyboard preview.
   The React layer talks to the exported `engine` singleton.
   ============================================================ */
import * as Tone from "tone";
import { SynthInstrument } from "./synth";
import { createDrumVoice, type DrumVoice } from "./drums";
import { PRESETS_BY_ID } from "./presets";
import { useProjectStore } from "../state/projectStore";
import { useMeterStore } from "../state/meterStore";
import type { Master, SynthPreset, Track } from "../state/types";

interface TrackNodes {
  channel: Tone.Channel;
  meter: Tone.Meter;
  synth?: SynthInstrument;
  presetId?: string | null;
  lanes?: Map<string, DrumVoice>; // drum kit: laneId -> voice
}

function dbToWidth(level: number): number {
  // meter dB (-Infinity..6) -> 0..1 bar height
  if (!isFinite(level)) return 0;
  return Math.max(0, Math.min(1, (level + 48) / 54));
}

class AudioEngine {
  private started = false;
  private tracks = new Map<string, TrackNodes>();

  private masterIn!: Tone.Gain;
  private drive!: Tone.Distortion;
  private delay!: Tone.FeedbackDelay;
  private reverb!: Tone.Reverb;
  private width!: Tone.StereoWidener;
  private limiter!: Tone.Limiter;
  private masterVol!: Tone.Volume;
  private masterMeter!: Tone.Meter;
  private waveform!: Tone.Analyser;
  private fft!: Tone.Analyser;

  private preview?: SynthInstrument;
  private previewPresetId?: string;

  private stepCount = 0;
  private repeatId?: number;
  private rafId?: number;

  /** Must be called from a user gesture. Idempotent. */
  async ensureStarted() {
    if (this.started) return;
    await Tone.start();
    this.buildMaster();
    this.buildTracks();
    this.buildScheduler();
    this.syncFromStore();
    this.started = true;
    this.startMeterLoop();
  }

  get isStarted() {
    return this.started;
  }

  private buildMaster() {
    this.masterIn = new Tone.Gain(1);
    this.drive = new Tone.Distortion({ distortion: 0.2, wet: 0 });
    this.delay = new Tone.FeedbackDelay({ delayTime: "8n", feedback: 0.35, wet: 0 });
    this.reverb = new Tone.Reverb({ decay: 3.2, wet: 0 });
    this.width = new Tone.StereoWidener(0.5);
    this.limiter = new Tone.Limiter(-1);
    this.masterVol = new Tone.Volume(-2);
    this.masterMeter = new Tone.Meter({ channelCount: 2, normalRange: false });
    this.waveform = new Tone.Analyser("waveform", 1024);
    this.fft = new Tone.Analyser("fft", 64);

    this.masterIn.chain(this.drive, this.delay, this.reverb, this.width, this.limiter, this.masterVol);
    this.masterVol.connect(this.masterMeter);
    this.masterVol.connect(this.waveform);
    this.masterVol.connect(this.fft);
    this.masterVol.toDestination();
  }

  private buildTracks() {
    const { tracks } = useProjectStore.getState();
    for (const t of tracks) this.addTrackNode(t);
  }

  private addTrackNode(t: Track) {
    const channel = new Tone.Channel({ volume: t.volumeDb, pan: t.pan / 50 });
    channel.mute = t.mute;
    channel.solo = t.solo;
    const meter = new Tone.Meter({ normalRange: false });
    channel.connect(this.masterIn);
    channel.connect(meter);

    const nodes: TrackNodes = { channel, meter };
    if (t.content.type === "synth") {
      const preset = PRESETS_BY_ID[t.content.presetId] ?? PRESETS_BY_ID["p_reese"];
      nodes.synth = new SynthInstrument(preset);
      nodes.synth.output.connect(channel);
      nodes.presetId = t.content.presetId;
    } else {
      nodes.lanes = new Map();
      for (const l of t.content.lanes) {
        const voice = createDrumVoice(l.kind);
        voice.output.connect(channel);
        nodes.lanes.set(l.id, voice);
      }
    }
    this.tracks.set(t.id, nodes);
  }

  private buildScheduler() {
    const transport = Tone.getTransport();
    transport.bpm.value = useProjectStore.getState().transport.bpm;
    this.stepCount = 0;
    this.repeatId = transport.scheduleRepeat((time) => {
      const state = useProjectStore.getState();
      const len = state.settings.patternLen;
      const step = this.stepCount % len;
      for (const t of state.tracks) {
        const n = this.tracks.get(t.id);
        if (!n) continue;
        if (t.content.type === "synth" && n.synth) {
          const oct = (PRESETS_BY_ID[t.content.presetId]?.oscA.octave ?? 0) * 12;
          for (const note of t.content.notes) {
            if (note.start !== step) continue;
            const pitch = Tone.Frequency(note.pitch).transpose(oct).toNote();
            n.synth.triggerAttackRelease(pitch, `0:0:${note.length}`, time, note.velocity);
          }
        } else if (t.content.type === "drum" && n.lanes) {
          for (const l of t.content.lanes) {
            if (!l.steps[step] || l.mute) continue;
            const voice = n.lanes.get(l.id);
            voice?.trigger(time, (l.velocities[step] || 0.9) * l.params.level + 0.001);
          }
        }
      }
      const display = step;
      Tone.getDraw().schedule(() => {
        useMeterStore.getState().setPlayhead(display);
        const bar = Math.floor(this.stepCount / len) + 1;
        const beat = Math.floor(step / 4) + 1;
        const sub = (step % 4) + 1;
        useMeterStore.getState().setPosition(
          `${String(bar).padStart(3, "0")} . ${beat} . ${String(sub).padStart(2, "0")}`,
        );
      }, time);
      this.stepCount++;
    }, "16n");
  }

  private startMeterLoop() {
    const tick = () => {
      // per-track meters
      const levels: number[] = [];
      let i = 0;
      for (const [, n] of this.tracks) {
        const v = n.meter.getValue();
        levels[i++] = dbToWidth(typeof v === "number" ? v : v[0]);
      }
      useMeterStore.getState().setTrackLevels(levels);
      // master L/R
      const m = this.masterMeter.getValue();
      if (Array.isArray(m)) useMeterStore.getState().setMaster(dbToWidth(m[0]), dbToWidth(m[1]));
      else useMeterStore.getState().setMaster(dbToWidth(m), dbToWidth(m));
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  // ---- transport ----
  play() {
    Tone.getTransport().start();
  }
  pause() {
    Tone.getTransport().pause();
  }
  stop() {
    Tone.getTransport().stop();
    this.stepCount = 0;
    useMeterStore.getState().setPlayhead(-1);
  }

  // ---- sync store -> nodes ----
  syncFromStore() {
    if (!this.started) return;
    const st = useProjectStore.getState();
    const transport = Tone.getTransport();
    transport.bpm.rampTo(st.transport.bpm, 0.05);
    transport.swing = st.transport.swing;
    transport.swingSubdivision = "16n";
    transport.loop = st.transport.loop;
    transport.loopStart = 0;
    transport.loopEnd = `0:0:${st.settings.patternLen}`;

    this.applyMaster(st.master);

    const anySolo = st.tracks.some((t) => t.solo);
    for (const t of st.tracks) {
      const n = this.tracks.get(t.id);
      if (!n) continue;
      n.channel.volume.value = t.volumeDb;
      n.channel.pan.value = t.pan / 50;
      n.channel.mute = t.mute || (anySolo && !t.solo);
      if (t.content.type === "synth" && n.synth) {
        const preset = PRESETS_BY_ID[t.content.presetId] ?? PRESETS_BY_ID["p_reese"];
        n.synth.update(preset);
        n.presetId = t.content.presetId;
      }
    }
  }

  private applyMaster(m: Master) {
    this.masterVol.volume.rampTo(m.masterDb, 0.05);
    this.drive.wet.rampTo(m.drive, 0.1);
    this.drive.distortion = 0.2 + m.drive * 0.6;
    this.delay.wet.rampTo(m.delay, 0.1);
    this.reverb.wet.rampTo(m.reverb, 0.1);
    this.width.width.rampTo(m.width, 0.1);
  }

  /** Update a live-edited preset on whichever track(s) use it + preview. */
  refreshPreset(preset: SynthPreset) {
    for (const [, n] of this.tracks) {
      if (n.synth && n.presetId === preset.id) n.synth.update(preset);
    }
    if (this.preview && this.previewPresetId === preset.id) this.preview.update(preset);
  }

  // ---- keyboard preview ----
  private ensurePreview(): SynthInstrument | undefined {
    if (!this.started) return undefined;
    const { selectedPresetId, presets } = useProjectStore.getState();
    const preset = presets.find((p) => p.id === selectedPresetId) ?? presets[0];
    if (!this.preview || this.previewPresetId !== preset.id) {
      this.preview?.dispose();
      this.preview = new SynthInstrument(preset);
      this.preview.output.connect(this.masterIn);
      this.previewPresetId = preset.id;
      this.warmupPreview();
    }
    return this.preview;
  }

  /** Pre-allocate PolySynth voices so first notes don't pay allocation cost. */
  private warmupPreview() {
    if (!this.preview) return;
    const t = Tone.now() + 0.05;
    for (let i = 0; i < 8; i++) {
      this.preview.triggerAttackRelease("C4", 0.001, t, 0.0001);
    }
  }

  /** noteOn with optional explicit audio time (for MIDI lookahead scheduling). */
  noteOn(note: string, vel = 0.9, time?: number) {
    this.ensurePreview()?.triggerAttack(note, time, vel);
  }
  noteOff(note: string, time?: number) {
    this.preview?.triggerRelease(note, time);
  }

  /** Play a note through a specific synth track's own instrument. */
  trackNoteOn(trackId: string, note: string, vel = 0.9) {
    this.tracks.get(trackId)?.synth?.triggerAttack(note, undefined, vel);
  }
  trackNoteOff(trackId: string, note: string) {
    this.tracks.get(trackId)?.synth?.triggerRelease(note);
  }

  /** Trigger one drum lane once (pad tap / audition). */
  auditionLane(trackId: string, laneId: string, vel = 0.9) {
    const voice = this.tracks.get(trackId)?.lanes?.get(laneId);
    voice?.trigger(Tone.now(), vel);
  }

  // ---- visualizer reads ----
  getWaveform(): Float32Array | null {
    if (!this.started) return null;
    return this.waveform.getValue() as Float32Array;
  }
  getSpectrum(): Float32Array | null {
    if (!this.started) return null;
    return this.fft.getValue() as Float32Array;
  }

  /** Tear down the transport callback + meter loop (not used while the
   *  singleton lives for the whole app, but keeps resources reclaimable). */
  dispose() {
    if (this.repeatId !== undefined) Tone.getTransport().clear(this.repeatId);
    if (this.rafId !== undefined) cancelAnimationFrame(this.rafId);
  }
}

export const engine = new AudioEngine();
