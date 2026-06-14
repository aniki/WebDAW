/* ============================================================
   WEBSYNTH — transient meter/playhead store
   Updated at audio/animation rate by the engine. Kept separate
   from projectStore so 60fps writes only re-render meters.
   ============================================================ */
import { create } from "zustand";

interface MeterState {
  playhead: number;
  trackLevels: number[];
  masterL: number;
  masterR: number;
  position: string;
  midiConnected: boolean;
  midiQueueMs: number;   // JS event-queue delay (last note)
  midiHwMs: number;      // AudioContext output+base latency (hardware)
  setPlayhead: (s: number) => void;
  setTrackLevels: (l: number[]) => void;
  setMaster: (l: number, r: number) => void;
  setPosition: (p: string) => void;
  setMidiConnected: (v: boolean) => void;
  setMidiLatency: (queueMs: number, hwMs: number) => void;
}

export const useMeterStore = create<MeterState>((set) => ({
  playhead: -1,
  trackLevels: new Array(8).fill(0),
  masterL: 0,
  masterR: 0,
  position: "001 . 1 . 01",
  midiConnected: false,
  midiQueueMs: 0,
  midiHwMs: 0,
  setPlayhead: (playhead) => set({ playhead }),
  setTrackLevels: (trackLevels) => set({ trackLevels }),
  setMaster: (masterL, masterR) => set({ masterL, masterR }),
  setPosition: (position) => set({ position }),
  setMidiConnected: (midiConnected) => set({ midiConnected }),
  setMidiLatency: (midiQueueMs, midiHwMs) => set({ midiQueueMs, midiHwMs }),
}));
