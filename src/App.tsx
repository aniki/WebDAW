/* ============================================================
   WEBSYNTH — app shell + router.
   ============================================================ */
import { useEffect } from "react";
import { NavRail } from "./shell/NavRail";
import { Transport } from "./shell/Transport";
import { SeqView } from "./views/SeqView";
import { SynthView } from "./views/SynthView";
import { SettingsView } from "./views/SettingsView";
import { PianoRollView } from "./views/PianoRollView";
import { BeatView } from "./views/BeatView";
import { useProjectStore } from "./state/projectStore";
import { useAudioSync } from "./audio/useAudioSync";
import { useMidi } from "./audio/useMidi";
import type { AccentId } from "./state/types";

const ACCENT_VARS: Record<AccentId, { base: string; bright: string; glow: string; soft: string }> = {
  cyan: { base: "#2fe6ff", bright: "#7df3ff", glow: "rgba(47,230,255,0.55)", soft: "rgba(47,230,255,0.16)" },
  violet: { base: "#8a7cff", bright: "#b9adff", glow: "rgba(138,124,255,0.55)", soft: "rgba(138,124,255,0.16)" },
  mint: { base: "#34e3b0", bright: "#88f5d4", glow: "rgba(52,227,176,0.55)", soft: "rgba(52,227,176,0.16)" },
  amber: { base: "#ffb454", bright: "#ffd49a", glow: "rgba(255,180,84,0.55)", soft: "rgba(255,180,84,0.16)" },
  pink: { base: "#ff5fa8", bright: "#ffa3cd", glow: "rgba(255,95,168,0.55)", soft: "rgba(255,95,168,0.16)" },
};

export default function App() {
  useAudioSync();
  useMidi();
  const view = useProjectStore((s) => s.currentView);
  const accent = useProjectStore((s) => s.settings.accentColor);

  // live accent theming
  useEffect(() => {
    const v = ACCENT_VARS[accent];
    const root = document.documentElement;
    root.style.setProperty("--accent", v.base);
    root.style.setProperty("--accent-bright", v.bright);
    root.style.setProperty("--accent-glow", v.glow);
    root.style.setProperty("--accent-glow-soft", v.soft);
  }, [accent]);

  return (
    <div className="app">
      <NavRail />
      <Transport />
      <main className="main" key={view}>
        {view === "seq" && <SeqView />}
        {view === "synth" && <SynthView />}
        {view === "set" && <SettingsView />}
        {view === "roll" && <PianoRollView />}
        {view === "beat" && <BeatView />}
      </main>
    </div>
  );
}
