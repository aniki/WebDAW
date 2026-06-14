/* ============================================================
   Web MIDI API — connects all MIDI inputs, routes noteOn/noteOff
   to the engine, and measures two latency components:
     • midiQueueMs  — JS event-queue delay (performance.now - e.timeStamp)
     • midiHwMs     — AudioContext output+base latency (hardware buffer)
   Hot path is fully synchronous once audio is started.
   ============================================================ */
import { useEffect } from "react";
import * as Tone from "tone";
import { engine } from "./engine";
import { startAudio } from "./useAudioSync";
import { midiToPitch } from "../lib/pitch";
import { useMeterStore } from "../state/meterStore";

// Rolling average over last N samples
function makeRolling(n: number) {
  const buf: number[] = [];
  return (v: number) => {
    buf.push(v);
    if (buf.length > n) buf.shift();
    return buf.reduce((a, b) => a + b, 0) / buf.length;
  };
}

export function useMidi() {
  useEffect(() => {
    if (!navigator.requestMIDIAccess) return;

    let midiAccess: MIDIAccess | null = null;
    const avgQueue = makeRolling(16);

    // Latency measurements are written here by the hot path and flushed to the
    // React store via rAF — completely decoupled from note triggering so that
    // React re-renders never block onmidimessage handlers.
    let pendingQueue = 0;
    let pendingHw = 0;
    let rafId = 0;

    const flushLatency = () => {
      useMeterStore.getState().setMidiLatency(pendingQueue, pendingHw);
      rafId = 0;
    };

    const onMessage = (e: MIDIMessageEvent) => {
      const data = e.data;
      if (!data || data.length < 2) return;

      const status   = data[0] & 0xf0;
      const isNoteOn  = status === 0x90 && data.length >= 3 && data[2] > 0;
      const isNoteOff = status === 0x80 || (status === 0x90 && data.length >= 3 && data[2] === 0);

      if (!isNoteOn && !isNoteOff) return;

      if (isNoteOn) {
        if (!engine.isStarted) { startAudio(); return; }

        // NoteOn scheduled 16ms ahead, NoteOff 8ms ahead (below).
        // The 8ms gap guarantees NoteOff is always processed before the next
        // NoteOn for the same pitch, even during rapid chord repetition.
        const audioTime = Tone.now() + 0.016;
        engine.noteOn(midiToPitch(data[1]), data[2] / 127, audioTime);

        // Accumulate measurements — push to React only on next animation frame
        pendingQueue = avgQueue(performance.now() - e.timeStamp);
        const ctx = Tone.getContext().rawContext as AudioContext;
        pendingHw = ((ctx.outputLatency ?? 0) + (ctx.baseLatency ?? 0)) * 1000;
        if (!rafId) rafId = requestAnimationFrame(flushLatency);
      } else {
        if (!engine.isStarted) return;
        engine.noteOff(midiToPitch(data[1]), Tone.now() + 0.008);
      }
    };

    const bindInputs = (access: MIDIAccess) => {
      let count = 0;
      for (const input of access.inputs.values()) {
        input.onmidimessage = onMessage;
        count++;
      }
      useMeterStore.getState().setMidiConnected(count > 0);
    };

    navigator.requestMIDIAccess({ sysex: false })
      .then((access) => {
        midiAccess = access;
        bindInputs(access);
        access.onstatechange = () => bindInputs(access);
      })
      .catch(() => { /* MIDI unavailable or denied */ });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (midiAccess) {
        for (const input of midiAccess.inputs.values()) {
          input.onmidimessage = null;
        }
      }
      useMeterStore.getState().setMidiConnected(false);
    };
  }, []);
}
