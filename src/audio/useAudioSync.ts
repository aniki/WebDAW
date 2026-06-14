/* ============================================================
   useAudioSync — bridges the React store to the audio engine.
   Mount once (in App). Pushes store changes into Tone nodes and
   mirrors the play/stop transport state.
   ============================================================ */
import { useEffect } from "react";
import { engine } from "./engine";
import { useProjectStore } from "../state/projectStore";

export function useAudioSync() {
  const transport = useProjectStore((s) => s.transport);
  const tracks = useProjectStore((s) => s.tracks);
  const master = useProjectStore((s) => s.master);
  const presets = useProjectStore((s) => s.presets);
  const selectedPresetId = useProjectStore((s) => s.selectedPresetId);

  // push musical state into the (possibly not-yet-started) engine
  useEffect(() => {
    engine.syncFromStore();
  }, [tracks, master, transport.bpm, transport.swing, transport.loop]);

  // live preset edits → tracks using it + keyboard preview
  useEffect(() => {
    const p = presets.find((x) => x.id === selectedPresetId);
    if (p) engine.refreshPreset(p);
  }, [presets, selectedPresetId]);

  // play / pause transitions
  useEffect(() => {
    if (!engine.isStarted) return;
    if (transport.playing) engine.play();
    else engine.pause();
  }, [transport.playing]);
}

/** Call from a user gesture before starting playback / playing notes. */
export async function startAudio() {
  await engine.ensureStarted();
  engine.syncFromStore();
}
