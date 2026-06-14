/* ============================================================
   VIEW — Channel Rack. Overview/arrangement: each track shows a
   miniature of its sequencing; click a track to open its editor.
   ============================================================ */
import { I } from "../components/icons";
import { Knob } from "../components/Knob";
import { HFader } from "../components/Fader";
import { VUMeterH } from "../components/Meters";
import { MiniPianoRoll, MiniBeatGrid } from "../components/MiniViews";
import { Segmented } from "../components/widgets";
import { useProjectStore } from "../state/projectStore";
import { useMeterStore } from "../state/meterStore";

function dB(v: number) { return (v > 0 ? "+" : "") + v.toFixed(1); }
function panStr(p: number) { return p === 0 ? "C" : p < 0 ? Math.abs(Math.round(p)) + "L" : Math.round(p) + "R"; }

export function SeqView() {
  const tracks = useProjectStore((s) => s.tracks);
  const presets = useProjectStore((s) => s.presets);
  const patternLen = useProjectStore((s) => s.settings.patternLen);
  const master = useProjectStore((s) => s.master);
  const setMaster = useProjectStore((s) => s.setMaster);
  const setTrackVolume = useProjectStore((s) => s.setTrackVolume);
  const setTrackPan = useProjectStore((s) => s.setTrackPan);
  const toggleMute = useProjectStore((s) => s.toggleMute);
  const toggleSolo = useProjectStore((s) => s.toggleSolo);
  const openTrack = useProjectStore((s) => s.openTrack);
  const levels = useMeterStore((s) => s.trackLevels);

  return (
    <div>
      <div className="view-head">
        <div>
          <div className="view-title">Channel Rack</div>
          <div className="view-sub">Aperçu des pistes · clique une piste pour l'éditer</div>
        </div>
        <div style={{ flex: 1 }} />
        <Segmented value="A" options={[{ value: "A", label: "A" }, { value: "B", label: "B" }, { value: "C", label: "C" }, { value: "D", label: "D" }]} />
        <div className="chip"><span className="ic"><I.plus width="13" height="13" /></span>Pattern</div>
        <div className="readout"><span className="lbl">Steps</span><span className="val sm mono">{patternLen}</span></div>
      </div>

      <div className="panel" style={{ overflow: "hidden" }}>
        <div className="seqrow seqhead">
          <div className="seq-left flbl" style={{ paddingLeft: 14 }}>Instrument</div>
          <div className="seq-ctl flbl" style={{ justifyContent: "center" }}>Mute</div>
          <div className="seq-pan flbl">Pan</div>
          <div className="seq-vol flbl">Volume</div>
          <div className="seq-meter flbl">Lvl</div>
          <div className="seq-steps flbl">Aperçu — clique pour éditer</div>
        </div>

        {tracks.map((c, i) => {
          const content = c.content;
          const isSynth = content.type === "synth";
          const presetName = content.type === "synth" ? presets.find((p) => p.id === content.presetId)?.name : null;
          const voiceCount = content.type === "drum" ? content.lanes.length : 0;
          return (
            <div className="seqrow" key={c.id}>
              <div className="seq-left" style={{ cursor: "pointer" }} onClick={() => openTrack(c.id)}>
                <div className="seq-color" style={{ background: c.color, boxShadow: `0 0 10px ${c.color}` }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text)", whiteSpace: "nowrap" }}>{c.name}</div>
                  <div className="chip" style={{ padding: "3px 8px", marginTop: 3, fontSize: 10, fontWeight: 500 }}>
                    <span className="ic" style={{ color: c.color }}>{isSynth ? <I.synth width="12" height="12" /> : <I.drum width="12" height="12" />}</span>
                    {isSynth ? presetName : `Kit · ${voiceCount} voix`}
                    <span className="caret"><I.caret width="11" height="11" style={{ transform: "rotate(-90deg)" }} /></span>
                  </div>
                </div>
              </div>
              <div className="seq-ctl">
                <button className={"pill m" + (c.mute ? " active" : "")} onClick={() => toggleMute(c.id)}>M</button>
                <button className={"pill s" + (c.solo ? " active" : "")} onClick={() => toggleSolo(c.id)}>S</button>
              </div>
              <div className="seq-pan">
                <Knob value={(c.pan + 50) / 100} size={36} bipolar display={panStr(c.pan)} color={c.color}
                  onChange={(v) => setTrackPan(c.id, Math.round(v * 100 - 50))} onReset={() => setTrackPan(c.id, 0)} />
              </div>
              <div className="seq-vol">
                <HFader value={(c.volumeDb + 24) / 30} color={c.color} onChange={(v) => setTrackVolume(c.id, Math.round((v * 30 - 24) * 10) / 10)} />
                <div className="mono" style={{ fontSize: 10, color: "var(--text-2)", width: 38, textAlign: "right" }}>{dB(c.volumeDb)}</div>
              </div>
              <div className="seq-meter">
                <VUMeterH level={c.mute ? 0 : levels[i] ?? 0} width={46} segs={12} />
              </div>
              <div className="seq-steps" style={{ cursor: "pointer" }} onClick={() => openTrack(c.id)}>
                {c.content.type === "synth"
                  ? <MiniPianoRoll notes={c.content.notes} steps={patternLen} color={c.color} h={48} />
                  : <MiniBeatGrid lanes={c.content.lanes} steps={patternLen} h={48} />}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ display: "flex", gap: 12, marginTop: 14, flexWrap: "wrap" }}>
        <div className="panel" style={{ flex: 1, minWidth: 280, padding: 14, display: "flex", alignItems: "center", gap: 16 }}>
          <div className="flbl" style={{ writingMode: "vertical-rl", transform: "rotate(180deg)", letterSpacing: ".18em" }}>Master FX</div>
          <Knob value={master.reverb} size={48} label="Reverb" display={`${Math.round(master.reverb * 100)}%`} onChange={(v) => setMaster({ reverb: v })} />
          <Knob value={master.delay} size={48} label="Delay" display={`${Math.round(master.delay * 100)}%`} onChange={(v) => setMaster({ delay: v })} />
          <Knob value={master.drive} size={48} label="Drive" display={(master.drive * 10).toFixed(1)} onChange={(v) => setMaster({ drive: v })} />
          <Knob value={master.width} size={48} label="Width" display={`${Math.round(master.width * 200)}%`} color="var(--violet)" onChange={(v) => setMaster({ width: v })} />
          <div className="tp-divider" style={{ height: 56 }} />
          <Knob value={(master.masterDb + 24) / 30} size={56} label="Master" display={`${master.masterDb.toFixed(1)} dB`} color="var(--cyan-bright)" onChange={(v) => setMaster({ masterDb: Math.round((v * 30 - 24) * 10) / 10 })} />
        </div>
        <div className="panel" style={{ width: 300, padding: 14 }}>
          <div className="flbl" style={{ marginBottom: 10 }}>Pattern Browser</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {([["Verse Loop", "A · 4 bars", true], ["Drop", "B · 8 bars", false], ["Break", "C · 2 bars", false]] as const).map(([n, m, act], i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 9, padding: "7px 10px", borderRadius: 7, background: act ? "rgba(47,230,255,0.08)" : "var(--inset)", border: `1px solid ${act ? "rgba(47,230,255,0.3)" : "var(--line)"}` }}>
                <div style={{ width: 7, height: 7, borderRadius: 7, background: act ? "var(--accent)" : "var(--text-faint)", boxShadow: act ? "0 0 8px var(--accent-glow)" : "none" }} />
                <div style={{ fontSize: 12, fontWeight: 600, color: act ? "var(--text)" : "var(--text-2)", whiteSpace: "nowrap" }}>{n}</div>
                <div className="mono" style={{ marginLeft: "auto", flexShrink: 0, fontSize: 9.5, color: "var(--text-dim)", whiteSpace: "nowrap" }}>{m}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
