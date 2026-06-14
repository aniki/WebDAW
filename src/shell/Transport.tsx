/* ============================================================
   Transport — top bar: brand, transport buttons, readouts,
   master VU. Wired to the store + engine.
   ============================================================ */
import { I } from "../components/icons";
import { useProjectStore } from "../state/projectStore";
import { useMeterStore } from "../state/meterStore";
import { engine } from "../audio/engine";
import { startAudio } from "../audio/useAudioSync";

export function Transport() {
  const { playing, recording, loop, bpm, signature } = useProjectStore((s) => s.transport);
  const togglePlay = useProjectStore((s) => s.togglePlay);
  const stop = useProjectStore((s) => s.stop);
  const toggleRec = useProjectStore((s) => s.toggleRec);
  const toggleLoop = useProjectStore((s) => s.toggleLoop);
  const setView = useProjectStore((s) => s.setView);
  const masterDb = useProjectStore((s) => s.master.masterDb);
  const pattern = "Verse · A";

  const masterL = useMeterStore((s) => s.masterL);
  const masterR = useMeterStore((s) => s.masterR);
  const position = useMeterStore((s) => s.position);
  const midiConnected = useMeterStore((s) => s.midiConnected);
  const midiQueueMs = useMeterStore((s) => s.midiQueueMs);
  const midiHwMs = useMeterStore((s) => s.midiHwMs);

  const onPlay = async () => {
    await startAudio();
    togglePlay();
  };
  const onStop = () => {
    engine.stop();
    stop();
  };

  return (
    <div className="transport">
      <div className="brand">
        <span style={{ color: "var(--accent)", filter: "drop-shadow(0 0 8px var(--accent-glow))" }}><I.logo width="26" height="26" /></span>
        <span className="brand-name">WEB<b>SYNTH</b></span>
      </div>
      <div className="tp-divider" />

      <div className="tp-group">
        <button className={"tp-btn rec" + (recording ? " active" : "")} onClick={toggleRec}><I.rec /></button>
        <button className="tp-btn" onClick={onStop}><I.stop /></button>
        <button className={"tp-btn play" + (playing ? " active" : "")} onClick={onPlay}><I.play /></button>
        <button className="tp-btn" style={loop ? { color: "var(--accent)", borderColor: "rgba(47,230,255,0.4)" } : {}} onClick={toggleLoop}><I.loop /></button>
        <button className="tp-btn"><I.metro /></button>
      </div>
      <div className="tp-divider" />

      <div className="readout"><span className="lbl">Tempo</span><span className="val">{bpm.toFixed(1)}</span></div>
      <div className="readout"><span className="lbl">Position</span><span className="val">{position}</span></div>
      <div className="readout"><span className="lbl">Sig</span><span className="val sm">{signature}</span></div>
      <div className="readout"><span className="lbl">Pattern</span><span className="val sm">{pattern}</span></div>

      {midiConnected && (
        <div className="readout" title={`Queue: ${midiQueueMs.toFixed(1)}ms · HW: ${midiHwMs.toFixed(1)}ms`}>
          <span className="lbl" style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <span style={{ width: 5, height: 5, borderRadius: 5, background: "var(--accent)", boxShadow: "0 0 6px var(--accent-glow)", display: "inline-block" }} />
            MIDI
          </span>
          <span className="val sm mono">{(midiQueueMs + midiHwMs).toFixed(0)}<span style={{ fontSize: 8, color: "var(--text-dim)" }}>ms</span></span>
        </div>
      )}

      <div className="tp-spacer" />

      <div className="master-meter">
        <div className="mm-row"><span className="ch">L</span><div className="mm-bar"><div className="mm-fill" style={{ width: `${masterL * 100}%` }} /></div></div>
        <div className="mm-row"><span className="ch">R</span><div className="mm-bar"><div className="mm-fill" style={{ width: `${masterR * 100}%` }} /></div></div>
      </div>
      <div className="readout"><span className="lbl">Master</span><span className="val sm mono">{masterDb.toFixed(1)}</span></div>
      <button className="tp-btn" onClick={() => setView("set")}><I.gear /></button>
    </div>
  );
}
