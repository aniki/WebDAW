/* ============================================================
   VIEW — Beat sequencer (drum kit tracks). One shared kit, two
   interchangeable editors: 808 (analog voices + knobs) and Pads
   (MPC grid). Both edit the same lanes.
   ============================================================ */
import { I } from "../components/icons";
import { Knob } from "../components/Knob";
import { Pad } from "../components/Pad";
import { Segmented } from "../components/widgets";
import { startAudio } from "../audio/useAudioSync";
import { engine } from "../audio/engine";
import { useProjectStore } from "../state/projectStore";
import { useMeterStore } from "../state/meterStore";
import type { DrumLane } from "../state/types";

export function BeatView() {
  const trackId = useProjectStore((s) => s.selectedTrackId);
  const track = useProjectStore((s) => s.tracks.find((t) => t.id === trackId));
  const backToRack = useProjectStore((s) => s.backToRack);
  const setDrumEditor = useProjectStore((s) => s.setDrumEditor);

  if (!track || track.content.type !== "drum") {
    return (
      <div>
        <div className="view-head">
          <button className="chip" onClick={backToRack}><I.caret width="13" height="13" style={{ transform: "rotate(90deg)" }} />Rack</button>
          <div><div className="view-title">Beat Sequencer</div><div className="view-sub">Aucune piste batterie sélectionnée</div></div>
        </div>
      </div>
    );
  }
  const editor = track.content.editor;

  return (
    <div>
      <div className="view-head">
        <button className="chip" onClick={backToRack}><I.caret width="13" height="13" style={{ transform: "rotate(90deg)" }} />Rack</button>
        <div>
          <div className="view-title">Beat Sequencer</div>
          <div className="view-sub">{track.name} · {track.content.lanes.length} voix</div>
        </div>
        <div style={{ flex: 1 }} />
        <Segmented<"808" | "pads"> value={editor} onChange={(v) => setDrumEditor(track.id, v)}
          options={[{ value: "808", label: "808" }, { value: "pads", label: "Pads" }]} />
      </div>
      {editor === "808" ? <Editor808 trackId={track.id} /> : <EditorPads trackId={track.id} />}
    </div>
  );
}

/* ---------------- 808 editor ---------------- */
function Editor808({ trackId }: { trackId: string }) {
  const track = useProjectStore((s) => s.tracks.find((t) => t.id === trackId))!;
  const lanes = (track.content as Extract<typeof track.content, { type: "drum" }>).lanes;
  const bpm = useProjectStore((s) => s.transport.bpm);
  const swing = useProjectStore((s) => s.transport.swing);
  const setBpm = useProjectStore((s) => s.setBpm);
  const setSwing = useProjectStore((s) => s.setSwing);
  const setTrackVolume = useProjectStore((s) => s.setTrackVolume);
  const toggleLaneStep = useProjectStore((s) => s.toggleLaneStep);
  const setLaneParam = useProjectStore((s) => s.setLaneParam);
  const toggleLaneMute = useProjectStore((s) => s.toggleLaneMute);
  const playhead = useMeterStore((s) => s.playhead);

  const KN: [keyof DrumLane["params"], string][] = [["tone", "Tone"], ["decay", "Decay"], ["level", "Level"]];

  return (
    <div className="panel tr808" style={{ overflow: "hidden" }}>
      <div className="tr808-strip">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ fontFamily: "var(--display)", fontWeight: 700, fontSize: 15, letterSpacing: ".2em", color: "var(--amber)" }}>808</div>
          <div className="flbl" style={{ color: "var(--text-2)" }}>Drum Computer</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Knob value={(bpm - 40) / 200} size={42} label="Tempo" display={`${bpm.toFixed(0)}`} color="var(--amber)" onChange={(v) => setBpm(40 + v * 200)} />
          <Knob value={swing} size={42} label="Swing" display={`${Math.round(swing * 100)}%`} color="var(--amber)" onChange={setSwing} />
          <div className="tp-divider" style={{ height: 44 }} />
          <Knob value={(track.volumeDb + 24) / 30} size={48} label="Volume" display={`${track.volumeDb.toFixed(1)}dB`} color="var(--cyan-bright)" onChange={(v) => setTrackVolume(trackId, Math.round((v * 30 - 24) * 10) / 10)} />
        </div>
      </div>

      {lanes.map((d) => (
        <div className="tr808-row" key={d.id}>
          <div className="tr808-voice">
            <div className="tr808-ab" style={{ color: d.color, borderColor: `color-mix(in srgb, ${d.color} 40%, var(--line-2))` }}>{d.abbr}</div>
            <div style={{ width: 78 }}>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text)" }}>{d.name}</div>
              <button className={"pill m" + (d.mute ? " active" : "")} style={{ marginTop: 4, padding: "2px 7px", fontSize: 9 }} onClick={() => toggleLaneMute(trackId, d.id)}>MUTE</button>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              {KN.map(([k, lbl]) => (
                <Knob key={k} value={d.params[k]} size={32} label={lbl} color={d.color} onChange={(v) => setLaneParam(trackId, d.id, k, v)} />
              ))}
            </div>
          </div>
          <div className="tr808-steps">
            {d.steps.map((on, s) => {
              const beat = s % 4 === 0;
              const group = Math.floor(s / 4);
              const bezel = ["#ff5a52", "#ffb454", "#ffe66a", "#e8eef6"][group];
              return (
                <div key={s} style={{ position: "relative", paddingTop: 4 }} onPointerDown={() => toggleLaneStep(trackId, d.id, s)}>
                  <div style={{ height: 4, borderRadius: 2, marginBottom: 4, background: bezel, opacity: 0.6, boxShadow: `0 0 5px ${bezel}` }} />
                  <div style={{ height: 30, borderRadius: 5, cursor: "pointer",
                    background: on ? "linear-gradient(180deg, var(--amber), #c97a17)" : "linear-gradient(180deg, var(--raised), var(--panel))",
                    border: `1px solid ${on ? "var(--amber)" : beat ? "var(--line-2)" : "var(--line)"}`,
                    boxShadow: on ? "0 0 13px rgba(255,180,84,0.6), inset 0 1px 2px rgba(255,255,255,0.5)" : "var(--sh-1)",
                    outline: s === playhead ? "2px solid rgba(255,255,255,0.55)" : "none", outlineOffset: 1 }} />
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------------- Pads editor ---------------- */
function EditorPads({ trackId }: { trackId: string }) {
  const track = useProjectStore((s) => s.tracks.find((t) => t.id === trackId))!;
  const content = track.content as Extract<typeof track.content, { type: "drum" }>;
  const lanes = content.lanes;
  const selectedId = content.selectedLane;
  const sel = lanes.find((l) => l.id === selectedId) ?? lanes[0];
  const selectLane = useProjectStore((s) => s.selectLane);
  const toggleLaneStep = useProjectStore((s) => s.toggleLaneStep);
  const setLaneParam = useProjectStore((s) => s.setLaneParam);
  const setLaneVelocity = useProjectStore((s) => s.setLaneVelocity);
  const playhead = useMeterStore((s) => s.playhead);

  const tap = async (laneId: string) => {
    selectLane(trackId, laneId);
    await startAudio();
    engine.auditionLane(trackId, laneId);
  };

  const dragVel = (e: React.PointerEvent, step: number) => {
    const cell = e.currentTarget as HTMLElement;
    const rect = cell.getBoundingClientRect();
    const apply = (clientY: number) => {
      const v = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height));
      setLaneVelocity(trackId, sel.id, step, v);
    };
    apply(e.clientY);
    const move = (ev: PointerEvent) => apply(ev.clientY);
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  return (
    <div className="pads-layout">
      {/* PAD GRID */}
      <div className="panel" style={{ padding: 16 }}>
        <div className="panel-title" style={{ marginBottom: 14 }}><span className="dot">●</span> Pads</div>
        <div className="pad-grid">
          {lanes.map((p, i) => (
            <div key={p.id} style={{ position: "relative" }}>
              {p.id === selectedId && <div style={{ position: "absolute", inset: -3, borderRadius: 12, border: "1.5px solid var(--accent)", boxShadow: "0 0 12px var(--accent-glow)", pointerEvents: "none", zIndex: 2 }} />}
              <Pad label={p.name} sub={"PAD " + String(i + 1).padStart(2, "0")} active={!p.mute} color={p.color} glow={p.mute ? 0 : 1} big onTrigger={() => tap(p.id)} />
            </div>
          ))}
        </div>
      </div>

      {/* SELECTED PAD SEQUENCER */}
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div className="panel" style={{ padding: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <div style={{ width: 10, height: 10, borderRadius: 10, background: sel.color, boxShadow: `0 0 10px ${sel.color}` }} />
            <div style={{ fontFamily: "var(--display)", fontSize: 18, fontWeight: 700, color: "var(--text)" }}>{sel.name}</div>
            <span className="panel-tag" style={{ background: "rgba(255,180,84,0.1)", color: "var(--amber)", borderColor: "rgba(255,180,84,0.3)" }}>VOICE</span>
            <div style={{ flex: 1 }} />
            <Knob value={sel.params.level} size={40} label="Level" display={`${Math.round(sel.params.level * 100)}%`} color={sel.color} onChange={(v) => setLaneParam(trackId, sel.id, "level", v)} />
            <Knob value={sel.params.tone} size={40} label="Tone" display={`${Math.round(sel.params.tone * 100)}%`} color={sel.color} onChange={(v) => setLaneParam(trackId, sel.id, "tone", v)} />
            <Knob value={sel.params.decay} size={40} label="Decay" display={`${Math.round(sel.params.decay * 100)}%`} color={sel.color} onChange={(v) => setLaneParam(trackId, sel.id, "decay", v)} />
          </div>
          <div className="flbl" style={{ marginBottom: 8 }}>Sequence · {sel.steps.length} steps · glisser = vélocité</div>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${sel.steps.length},1fr)`, gap: 5 }}>
            {sel.steps.map((on, i) => {
              const beat = i % 4 === 0;
              return (
                <div key={i} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <div onPointerDown={(e) => (on ? dragVel(e, i) : toggleLaneStep(trackId, sel.id, i))}
                    style={{ height: 44, borderRadius: 6, cursor: "pointer", position: "relative",
                      background: on ? `linear-gradient(180deg, color-mix(in srgb, ${sel.color} 75%, #fff), ${sel.color})` : "linear-gradient(180deg, var(--raised), var(--panel))",
                      border: `1px solid ${on ? sel.color : beat ? "var(--line-2)" : "var(--line)"}`,
                      boxShadow: on ? `0 0 13px color-mix(in srgb, ${sel.color} 60%, transparent), inset 0 1px 2px rgba(255,255,255,0.5)` : "var(--sh-1)",
                      outline: i === playhead ? "2px solid rgba(255,255,255,0.5)" : "none", outlineOffset: 1 }}>
                    {on && <div style={{ position: "absolute", left: 3, right: 3, bottom: 3, height: (sel.velocities[i] || 0) * 32, borderRadius: 3, background: "rgba(255,255,255,0.32)", pointerEvents: "none" }} />}
                  </div>
                  <div className="mono" style={{ textAlign: "center", fontSize: 8, color: beat ? "var(--accent)" : "var(--text-faint)" }}>{i + 1}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* matrix overview */}
        <div className="panel" style={{ padding: 16, flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", marginBottom: 12 }}>
            <div className="panel-title"><span className="dot">●</span> Pattern Matrix</div>
            <div style={{ flex: 1 }} />
            <span className="flbl">{lanes.length} voix × {sel.steps.length} steps</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            {lanes.map((p) => (
              <div key={p.id} style={{ display: "grid", gridTemplateColumns: "92px 1fr", alignItems: "center", gap: 10 }}>
                <div onClick={() => selectLane(trackId, p.id)} style={{ fontSize: 9.5, fontWeight: 600, cursor: "pointer", color: p.id === selectedId ? "var(--text)" : "var(--text-dim)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  <span style={{ color: p.color }}>▍</span> {p.name}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: `repeat(${p.steps.length},1fr)`, gap: 3 }}>
                  {p.steps.map((on, si) => (
                    <div key={si} onPointerDown={() => toggleLaneStep(trackId, p.id, si)} style={{ height: 12, borderRadius: 2, cursor: "pointer",
                      background: on ? p.color : "rgba(120,160,200,0.07)",
                      boxShadow: on ? `0 0 5px color-mix(in srgb, ${p.color} 60%, transparent)` : "none",
                      marginLeft: si % 4 === 0 && si !== 0 ? 3 : 0,
                      outline: si === playhead ? "1px solid rgba(255,255,255,0.35)" : "none" }} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
