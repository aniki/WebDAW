/* ============================================================
   WEBSYNTH — project store (single source of truth)
   ============================================================ */
import { create } from "zustand";
import { PRESETS } from "../audio/presets";
import type {
  AccentId,
  DrumKind,
  DrumLane,
  Master,
  Note,
  Settings,
  SignatureId,
  SynthPreset,
  Track,
  Transport,
  ViewId,
} from "./types";

let nid = 0;
const uid = (p: string) => `${p}${nid++}`;

function step(s: string): number[] {
  return s.replace(/\s/g, "").split("").map((c) => (c === "1" ? 1 : 0));
}

/** Build a synth melody from compact "pitch@start:len" tokens (vel default 0.85). */
function melody(tokens: [pitch: string, start: number, len: number, vel?: number][]): Note[] {
  return tokens.map(([pitch, start, length, vel]) => ({ id: uid("n"), pitch, start, length, velocity: vel ?? 0.85 }));
}

function lane(kind: DrumKind, name: string, abbr: string, color: string, pat: string, params?: Partial<DrumLane["params"]>): DrumLane {
  const steps = step(pat);
  return {
    id: uid("l"),
    kind, name, abbr, color,
    mute: false,
    params: { tone: 0.5, decay: 0.5, level: 0.7, ...params },
    steps,
    velocities: steps.map((s) => (s ? 0.9 : 0)),
  };
}

const DRUM_LANES: DrumLane[] = [
  lane("kick", "Kick", "BD", "var(--amber)", "1000 0000 1000 0010"),
  lane("snare", "Snare", "SD", "var(--amber)", "0000 1000 0000 1000"),
  lane("clap", "Clap", "CP", "var(--pink)", "0000 1000 0000 1001"),
  lane("hatClosed", "Closed Hat", "CH", "var(--cyan)", "1010 1010 1010 1011"),
  lane("hatOpen", "Open Hat", "OH", "var(--cyan)", "0010 0010 0010 0010"),
  lane("perc", "Perc", "PC", "var(--violet)", "0001 0010 0100 0001"),
];

const INITIAL_TRACKS: Track[] = [
  {
    id: "t1", name: "Sub Bass", color: "var(--ch1)", volumeDb: -4.5, pan: 0, mute: false, solo: false, meterLevel: 0,
    content: { type: "synth", presetId: "p_reese", notes: melody([["C2", 0, 1, 0.95], ["C2", 4, 1], ["G1", 7, 1], ["C2", 10, 1], ["D#2", 12, 2]]) },
  },
  {
    id: "t2", name: "Pluck Lead", color: "var(--ch2)", volumeDb: -7.0, pan: -22, mute: false, solo: false, meterLevel: 0,
    content: { type: "synth", presetId: "p_pluck", notes: melody([["C4", 0, 2], ["D#4", 2, 2], ["G4", 4, 2], ["A#4", 6, 2], ["C5", 8, 2, 0.95], ["G4", 10, 2], ["D#4", 12, 2], ["C4", 14, 2]]) },
  },
  {
    id: "t3", name: "Pad", color: "var(--ch3)", volumeDb: -9.5, pan: 14, mute: false, solo: false, meterLevel: 0,
    content: { type: "synth", presetId: "p_pad", notes: melody([["C3", 0, 8, 0.7], ["D#3", 8, 8, 0.7]]) },
  },
  {
    id: "t4", name: "Arp", color: "var(--ch4)", volumeDb: -6.2, pan: 30, mute: false, solo: false, meterLevel: 0,
    content: { type: "synth", presetId: "p_arp", notes: melody([["C4", 0, 1], ["G4", 2, 1], ["D#4", 4, 1], ["A#4", 6, 1], ["C5", 8, 1], ["G4", 10, 1], ["D#4", 12, 1], ["A#4", 14, 1]]) },
  },
  {
    id: "t5", name: "Drums", color: "var(--ch5)", volumeDb: -2.0, pan: 0, mute: false, solo: false, meterLevel: 0,
    content: { type: "drum", lanes: DRUM_LANES, editor: "808", selectedLane: DRUM_LANES[0].id },
  },
];

const INITIAL_MASTER: Master = { masterDb: -2.0, reverb: 0.3, delay: 0.22, drive: 0.1, width: 0.6 };

const INITIAL_TRANSPORT: Transport = {
  playing: false, recording: false, loop: true, bpm: 124, swing: 0.0, signature: "4/4", metronome: false,
};

const INITIAL_SETTINGS: Settings = {
  key: "C", scaleType: "Minor", tuningHz: 440, scaleLock: true, patternLen: 16, accentColor: "cyan",
  sampleRate: "48 kHz", bufferSize: "256", countIn: "1 bar", globalQuantize: "1/16", limiterOn: true, dithering: true,
};

interface ProjectState {
  transport: Transport;
  tracks: Track[];
  presets: SynthPreset[];
  master: Master;
  settings: Settings;
  currentView: ViewId;
  selectedPresetId: string;
  selectedTrackId: string | null;

  // navigation
  setView: (v: ViewId) => void;
  setSelectedPreset: (id: string) => void;
  openTrack: (id: string) => void;
  backToRack: () => void;

  // transport
  togglePlay: () => void;
  stop: () => void;
  toggleRec: () => void;
  toggleLoop: () => void;
  toggleMetronome: () => void;
  setBpm: (bpm: number) => void;
  setSwing: (s: number) => void;
  setSignature: (s: SignatureId) => void;

  // track-level
  setTrackVolume: (trackId: string, db: number) => void;
  setTrackPan: (trackId: string, pan: number) => void;
  toggleMute: (trackId: string) => void;
  toggleSolo: (trackId: string) => void;
  setTrackPreset: (trackId: string, presetId: string) => void;

  // synth melody
  addNote: (trackId: string, note: Omit<Note, "id">) => void;
  removeNote: (trackId: string, noteId: string) => void;
  updateNote: (trackId: string, noteId: string, patch: Partial<Note>) => void;

  // drum kit
  toggleLaneStep: (trackId: string, laneId: string, step: number) => void;
  setLaneParam: (trackId: string, laneId: string, key: keyof DrumLane["params"], v: number) => void;
  toggleLaneMute: (trackId: string, laneId: string) => void;
  setLaneVelocity: (trackId: string, laneId: string, step: number, v: number) => void;
  selectLane: (trackId: string, laneId: string) => void;
  setDrumEditor: (trackId: string, editor: "808" | "pads") => void;

  // master / presets / settings
  setMaster: (patch: Partial<Master>) => void;
  updatePreset: (id: string, updater: (p: SynthPreset) => SynthPreset) => void;
  setSettings: (patch: Partial<Settings>) => void;
  setAccent: (a: AccentId) => void;
}

// helpers to map over tracks / nested content immutably
function mapTrack(tracks: Track[], id: string, fn: (t: Track) => Track): Track[] {
  return tracks.map((t) => (t.id === id ? fn(t) : t));
}
function mapLane(t: Track, laneId: string, fn: (l: DrumLane) => DrumLane): Track {
  if (t.content.type !== "drum") return t;
  return { ...t, content: { ...t.content, lanes: t.content.lanes.map((l) => (l.id === laneId ? fn(l) : l)) } };
}

export const useProjectStore = create<ProjectState>((set) => ({
  transport: INITIAL_TRANSPORT,
  tracks: INITIAL_TRACKS,
  presets: PRESETS,
  master: INITIAL_MASTER,
  settings: INITIAL_SETTINGS,
  currentView: "seq",
  selectedPresetId: "p_reese",
  selectedTrackId: null,

  setView: (currentView) => set({ currentView }),
  setSelectedPreset: (selectedPresetId) => set({ selectedPresetId }),
  openTrack: (id) =>
    set((st) => {
      const t = st.tracks.find((x) => x.id === id);
      if (!t) return {};
      return { selectedTrackId: id, currentView: t.content.type === "synth" ? "roll" : "beat" };
    }),
  backToRack: () => set({ currentView: "seq" }),

  togglePlay: () => set((st) => ({ transport: { ...st.transport, playing: !st.transport.playing } })),
  stop: () => set((st) => ({ transport: { ...st.transport, playing: false } })),
  toggleRec: () => set((st) => ({ transport: { ...st.transport, recording: !st.transport.recording } })),
  toggleLoop: () => set((st) => ({ transport: { ...st.transport, loop: !st.transport.loop } })),
  toggleMetronome: () => set((st) => ({ transport: { ...st.transport, metronome: !st.transport.metronome } })),
  setBpm: (bpm) => set((st) => ({ transport: { ...st.transport, bpm: Math.round(bpm * 10) / 10 } })),
  setSwing: (swing) => set((st) => ({ transport: { ...st.transport, swing } })),
  setSignature: (signature) => set((st) => ({ transport: { ...st.transport, signature } })),

  setTrackVolume: (id, db) => set((st) => ({ tracks: mapTrack(st.tracks, id, (t) => ({ ...t, volumeDb: db })) })),
  setTrackPan: (id, pan) => set((st) => ({ tracks: mapTrack(st.tracks, id, (t) => ({ ...t, pan })) })),
  toggleMute: (id) => set((st) => ({ tracks: mapTrack(st.tracks, id, (t) => ({ ...t, mute: !t.mute })) })),
  toggleSolo: (id) => set((st) => ({ tracks: mapTrack(st.tracks, id, (t) => ({ ...t, solo: !t.solo })) })),
  setTrackPreset: (id, presetId) =>
    set((st) => ({ tracks: mapTrack(st.tracks, id, (t) => (t.content.type === "synth" ? { ...t, content: { ...t.content, presetId } } : t)) })),

  addNote: (id, note) =>
    set((st) => ({ tracks: mapTrack(st.tracks, id, (t) => (t.content.type === "synth" ? { ...t, content: { ...t.content, notes: [...t.content.notes, { ...note, id: uid("n") }] } } : t)) })),
  removeNote: (id, noteId) =>
    set((st) => ({ tracks: mapTrack(st.tracks, id, (t) => (t.content.type === "synth" ? { ...t, content: { ...t.content, notes: t.content.notes.filter((n) => n.id !== noteId) } } : t)) })),
  updateNote: (id, noteId, patch) =>
    set((st) => ({ tracks: mapTrack(st.tracks, id, (t) => (t.content.type === "synth" ? { ...t, content: { ...t.content, notes: t.content.notes.map((n) => (n.id === noteId ? { ...n, ...patch } : n)) } } : t)) })),

  toggleLaneStep: (id, laneId, s) =>
    set((st) => ({ tracks: mapTrack(st.tracks, id, (t) => mapLane(t, laneId, (l) => {
      const on = l.steps[s] ? 0 : 1;
      return { ...l, steps: l.steps.map((v, i) => (i === s ? on : v)), velocities: l.velocities.map((v, i) => (i === s ? (on ? (v || 0.9) : 0) : v)) };
    })) })),
  setLaneParam: (id, laneId, key, v) =>
    set((st) => ({ tracks: mapTrack(st.tracks, id, (t) => mapLane(t, laneId, (l) => ({ ...l, params: { ...l.params, [key]: v } }))) })),
  toggleLaneMute: (id, laneId) =>
    set((st) => ({ tracks: mapTrack(st.tracks, id, (t) => mapLane(t, laneId, (l) => ({ ...l, mute: !l.mute }))) })),
  setLaneVelocity: (id, laneId, s, v) =>
    set((st) => ({ tracks: mapTrack(st.tracks, id, (t) => mapLane(t, laneId, (l) => ({ ...l, velocities: l.velocities.map((x, i) => (i === s ? v : x)), steps: l.steps.map((x, i) => (i === s && v > 0 ? 1 : x)) }))) })),
  selectLane: (id, laneId) =>
    set((st) => ({ tracks: mapTrack(st.tracks, id, (t) => (t.content.type === "drum" ? { ...t, content: { ...t.content, selectedLane: laneId } } : t)) })),
  setDrumEditor: (id, editor) =>
    set((st) => ({ tracks: mapTrack(st.tracks, id, (t) => (t.content.type === "drum" ? { ...t, content: { ...t.content, editor } } : t)) })),

  setMaster: (patch) => set((st) => ({ master: { ...st.master, ...patch } })),
  updatePreset: (id, updater) => set((st) => ({ presets: st.presets.map((p) => (p.id === id ? updater(p) : p)) })),
  setSettings: (patch) => set((st) => ({ settings: { ...st.settings, ...patch } })),
  setAccent: (accentColor) => set((st) => ({ settings: { ...st.settings, accentColor } })),
}));

export function presetById(presets: SynthPreset[], id: string | null): SynthPreset | null {
  if (!id) return null;
  return presets.find((p) => p.id === id) ?? null;
}
