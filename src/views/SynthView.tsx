/* ============================================================
   VIEW — Synthesizer. Edits the selected preset live; the engine
   reflects changes on tracks using it and on the keyboard preview.
   ============================================================ */
import { useState, useRef, useEffect, type ReactNode } from "react";
import { I } from "../components/icons";
import { Knob } from "../components/Knob";
import { ADSRGraph } from "../components/ADSRGraph";
import { Scope, Spectrum } from "../components/Visualizers";
import { Keyboard } from "../components/Keyboard";
import { Segmented } from "../components/widgets";
import { useProjectStore } from "../state/projectStore";
import { cutoffHz } from "../audio/synth";
import type { FilterType, LfoDest, SynthPreset, Waveform } from "../state/types";

function ModuleCard({ title, tag, children, style, accent = "var(--accent)" }: { title: string; tag?: string; children: ReactNode; style?: React.CSSProperties; accent?: string }) {
  return (
    <div className="panel" style={{ display: "flex", flexDirection: "column", ...style }}>
      <div className="panel-head" style={{ padding: "10px 14px" }}>
        <div className="module-led" style={{ background: accent, boxShadow: `0 0 8px ${accent}` }} />
        <span className="panel-title">{title}</span>
        <div style={{ flex: 1 }} />
        {tag && <span className="panel-tag">{tag}</span>}
      </div>
      <div style={{ padding: 14, flex: 1 }}>{children}</div>
    </div>
  );
}

const WAVES: { value: Waveform; icon: keyof typeof I }[] = [
  { value: "sine", icon: "wave_sine" }, { value: "tri", icon: "wave_tri" }, { value: "saw", icon: "wave_saw" }, { value: "sqr", icon: "wave_sqr" },
];
function WaveSel({ value, onChange }: { value: Waveform; onChange: (w: Waveform) => void }) {
  return (
    <Segmented value={value} onChange={onChange}
      options={WAVES.map((w) => { const Ic = I[w.icon]; return { value: w.value, label: <Ic width="22" height="13" /> }; })} />
  );
}

export function SynthView() {
  const selectedPresetId = useProjectStore((s) => s.selectedPresetId);
  const setSelectedPreset = useProjectStore((s) => s.setSelectedPreset);
  const presets = useProjectStore((s) => s.presets);
  const updatePreset = useProjectStore((s) => s.updatePreset);
  const preset = presets.find((p) => p.id === selectedPresetId) ?? presets[0];

  const idx = presets.findIndex((p) => p.id === preset.id);
  const cyclePreset = (dir: number) => setSelectedPreset(presets[(idx + dir + presets.length) % presets.length].id);

  const [showPresets, setShowPresets] = useState(false);
  const presetBarRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!showPresets) return;
    const handler = (e: MouseEvent) => {
      if (!presetBarRef.current?.contains(e.target as Node)) setShowPresets(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showPresets]);

  // patch helper
  const patch = (fn: (p: SynthPreset) => SynthPreset) => updatePreset(preset.id, fn);
  const setFilter = (k: keyof SynthPreset["filter"], v: number | FilterType) => patch((p) => ({ ...p, filter: { ...p.filter, [k]: v } }));
  const setAmp = (k: keyof SynthPreset["amp"], v: number) => patch((p) => ({ ...p, amp: { ...p.amp, [k]: v } }));
  const setLfo = <K extends keyof SynthPreset["lfo"]>(k: K, v: SynthPreset["lfo"][K]) => patch((p) => ({ ...p, lfo: { ...p.lfo, [k]: v } }));
  const setFx = (k: keyof SynthPreset["fx"], v: number) => patch((p) => ({ ...p, fx: { ...p.fx, [k]: v } }));
  const setOsc = (which: "oscA" | "oscB", k: keyof SynthPreset["oscA"], v: number | Waveform) => patch((p) => ({ ...p, [which]: { ...p[which], [k]: v } }));

  const oscs: ("oscA" | "oscB")[] = ["oscA", "oscB"];
  const oscColors = ["var(--ch1)", "var(--ch4)"];

  return (
    <div>
      <div style={{ position: "relative" }} ref={presetBarRef}>
        <div className="synth-preset-bar panel">
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <button className="tp-btn" onClick={() => cyclePreset(-1)}><I.caret width="16" height="16" style={{ transform: "rotate(90deg)" }} /></button>
            <button onClick={() => setShowPresets((v) => !v)} style={{ background: "none", border: "none", padding: 0, cursor: "pointer", textAlign: "left" }}>
              <div className="flbl">Preset · {String(idx + 1).padStart(3, "0")}</div>
              <div style={{ fontFamily: "var(--display)", fontSize: 19, fontWeight: 700, color: "var(--accent-bright)", display: "flex", alignItems: "center", gap: 8 }} className="glow-text">
                {preset.name}
                <I.caret width="12" height="12" style={{ transform: showPresets ? "rotate(0deg)" : "rotate(180deg)", transition: "transform 0.15s", color: "var(--accent)", opacity: 0.7 }} />
              </div>
            </button>
            <button className="tp-btn" onClick={() => cyclePreset(1)}><I.caret width="16" height="16" style={{ transform: "rotate(-90deg)" }} /></button>
          </div>
          <div style={{ flex: 1 }} />
          <div className="chip"><span className="ic"><I.synth width="13" height="13" /></span>Init Patch<span className="caret"><I.caret width="11" height="11" /></span></div>
          <button className="chip" style={{ color: "var(--accent)" }}><span className="ic"><I.save width="13" height="13" /></span>Save Preset</button>
          <button className="chip" style={{ background: "linear-gradient(180deg, rgba(47,230,255,0.18), rgba(47,230,255,0.06))", borderColor: "rgba(47,230,255,0.4)", color: "var(--accent-bright)" }}>
            <span className="ic"><I.plus width="13" height="13" /></span>Assigner à une piste
          </button>
        </div>

        {showPresets && (
          <div style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, width: "25%", minWidth: 200, zIndex: 200,
            background: "var(--panel)", border: "1px solid var(--line-2)", borderRadius: 10,
            boxShadow: "0 8px 32px rgba(0,0,0,0.6)", padding: 8,
            display: "flex", flexDirection: "column", gap: 4,
            maxHeight: 320, overflowY: "auto" }}>
            {presets.map((p) => {
              const act = p.id === preset.id;
              return (
                <div key={p.id} onMouseDown={() => { setSelectedPreset(p.id); setShowPresets(false); }}
                  style={{ display: "flex", alignItems: "center", gap: 9, padding: "7px 10px", borderRadius: 7, cursor: "pointer",
                    background: act ? "rgba(47,230,255,0.1)" : "var(--inset)",
                    border: `1px solid ${act ? "rgba(47,230,255,0.32)" : "var(--line)"}` }}>
                  <div style={{ width: 6, height: 6, borderRadius: 6, flexShrink: 0,
                    background: act ? "var(--accent)" : "var(--text-faint)",
                    boxShadow: act ? "0 0 8px var(--accent-glow)" : "none" }} />
                  <span style={{ fontSize: 11.5, fontWeight: 600, color: act ? "var(--text)" : "var(--text-2)", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</span>
                  <span className="mono" style={{ flexShrink: 0, fontSize: 8, color: "var(--text-dim)", padding: "2px 5px", borderRadius: 4, background: "rgba(120,160,200,0.08)" }}>{p.category}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="synth-grid">
        {/* OSC */}
        <ModuleCard title="Oscillateurs" tag="2 VOICE" style={{ gridColumn: "span 2" }}>
          <div style={{ display: "flex", gap: 22 }}>
            {oscs.map((key, i) => {
              const o = preset[key];
              return (
                <div key={key} style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                    <span className="flbl" style={{ color: oscColors[i] }}>{i ? "OSC B" : "OSC A"}</span>
                    <WaveSel value={o.wave} onChange={(w) => setOsc(key, "wave", w)} />
                  </div>
                  <div style={{ display: "flex", gap: 14, justifyContent: "space-around" }}>
                    <Knob value={(o.octave + 2) / 4} size={46} label="Octave" display={`${o.octave}`} bipolar color={oscColors[i]} onChange={(v) => setOsc(key, "octave", Math.round(v * 4 - 2))} onReset={() => setOsc(key, "octave", 0)} />
                    <Knob value={(o.detune + 50) / 100} size={46} label="Detune" display={`${o.detune > 0 ? "+" : ""}${Math.round(o.detune)}c`} bipolar color={oscColors[i]} onChange={(v) => setOsc(key, "detune", Math.round(v * 100 - 50))} onReset={() => setOsc(key, "detune", 0)} />
                    <Knob value={o.level} size={46} label="Level" display={`${Math.round(o.level * 100)}%`} color={oscColors[i]} onChange={(v) => setOsc(key, "level", v)} />
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--line)" }}>
            <Knob value={preset.mix} size={42} label="Mix A/B" display={`${Math.round(preset.mix * 100)}%`} onChange={(v) => patch((p) => ({ ...p, mix: v }))} />
            <Knob value={preset.noise} size={42} label="Noise" display={`${Math.round(preset.noise * 100)}%`} onChange={(v) => patch((p) => ({ ...p, noise: v }))} />
            <Knob value={preset.glideMs / 200} size={42} label="Glide" display={`${Math.round(preset.glideMs)}ms`} onChange={(v) => patch((p) => ({ ...p, glideMs: Math.round(v * 200) }))} />
            <Knob value={(preset.unison - 1) / 7} size={42} label="Unison" display={`${preset.unison} vc`} color="var(--violet)" onChange={(v) => patch((p) => ({ ...p, unison: Math.max(1, Math.round(1 + v * 7)) }))} />
            <Knob value={preset.spread} size={42} label="Spread" display={`${Math.round(preset.spread * 100)}%`} color="var(--violet)" onChange={(v) => patch((p) => ({ ...p, spread: v }))} />
          </div>
        </ModuleCard>

        {/* FILTER */}
        <ModuleCard title="Filtre" tag={preset.filter.type === "LP" ? "LP 24" : preset.filter.type} accent="var(--ch2)">
          <Segmented<FilterType> style={{ marginBottom: 14 }} value={preset.filter.type} onChange={(t) => setFilter("type", t)}
            options={[{ value: "LP", label: "LP" }, { value: "BP", label: "BP" }, { value: "HP", label: "HP" }, { value: "NOTCH", label: "NOTCH" }]} />
          <div style={{ display: "flex", gap: 12, justifyContent: "space-around" }}>
            <Knob value={preset.filter.cutoff} size={56} label="Cutoff" display={fmtHz(cutoffHz(preset.filter.cutoff))} color="var(--ch2)" onChange={(v) => setFilter("cutoff", v)} />
            <Knob value={preset.filter.reso} size={56} label="Reso" display={`${Math.round(preset.filter.reso * 100)}%`} color="var(--ch2)" onChange={(v) => setFilter("reso", v)} />
          </div>
          <div style={{ display: "flex", gap: 12, justifyContent: "space-around", marginTop: 12 }}>
            <Knob value={(preset.filter.envAmt + 1) / 2} size={40} label="Env Amt" display={`${Math.round(preset.filter.envAmt * 100)}%`} bipolar color="var(--ch2)" onChange={(v) => setFilter("envAmt", v * 2 - 1)} onReset={() => setFilter("envAmt", 0)} />
            <Knob value={preset.filter.keyTrk} size={40} label="Key Trk" display={`${Math.round(preset.filter.keyTrk * 100)}%`} color="var(--ch2)" onChange={(v) => setFilter("keyTrk", v)} />
            <Knob value={preset.filter.drive} size={40} label="Drive" display={`${Math.round(preset.filter.drive * 100)}%`} color="var(--ch2)" onChange={(v) => setFilter("drive", v)} />
          </div>
        </ModuleCard>

        {/* AMP ENV */}
        <ModuleCard title="Enveloppe" tag="ADSR · AMP" accent="var(--ch7)">
          <div style={{ background: "var(--inset)", borderRadius: 8, padding: 8, marginBottom: 12, border: "1px solid var(--line-2)" }}>
            <ADSRGraph a={preset.amp.a} d={preset.amp.d} s={preset.amp.s} r={preset.amp.r} w={230} h={70} color="var(--ch7)" />
          </div>
          <div style={{ display: "flex", gap: 10, justifyContent: "space-around" }}>
            <Knob value={preset.amp.a} size={40} label="Attack" display={fmtMs(0.001 + preset.amp.a * 1.5)} color="var(--ch7)" onChange={(v) => setAmp("a", v)} />
            <Knob value={preset.amp.d} size={40} label="Decay" display={fmtMs(0.01 + preset.amp.d * 1.2)} color="var(--ch7)" onChange={(v) => setAmp("d", v)} />
            <Knob value={preset.amp.s} size={40} label="Sustain" display={`${Math.round(preset.amp.s * 100)}%`} color="var(--ch7)" onChange={(v) => setAmp("s", v)} />
            <Knob value={preset.amp.r} size={40} label="Release" display={fmtMs(0.01 + preset.amp.r * 2.2)} color="var(--ch7)" onChange={(v) => setAmp("r", v)} />
          </div>
        </ModuleCard>

        {/* LFO */}
        <ModuleCard title="LFO" tag="MOD" accent="var(--violet)">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <WaveSel value={preset.lfo.wave} onChange={(w) => setLfo("wave", w)} />
            <Segmented value={preset.lfo.sync ? "SYNC" : "FREE"} onChange={(v) => setLfo("sync", v === "SYNC")} options={[{ value: "SYNC", label: "SYNC" }, { value: "FREE", label: "FREE" }]} />
          </div>
          <div style={{ display: "flex", gap: 10, justifyContent: "space-around" }}>
            <Knob value={preset.lfo.rate} size={46} label="Rate" display={`${(0.1 + preset.lfo.rate * 8).toFixed(1)}Hz`} color="var(--violet)" onChange={(v) => setLfo("rate", v)} />
            <Knob value={preset.lfo.depth} size={46} label="Depth" display={`${Math.round(preset.lfo.depth * 100)}%`} color="var(--violet)" onChange={(v) => setLfo("depth", v)} />
            <Knob value={preset.lfo.phase} size={46} label="Phase" display={`${Math.round(preset.lfo.phase * 360)}°`} color="var(--violet)" onChange={(v) => setLfo("phase", v)} />
          </div>
          <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--line)" }}>
            <div className="flbl" style={{ marginBottom: 8 }}>Destination</div>
            <Segmented<LfoDest> fill style={{ width: "100%" }} value={preset.lfo.dest} onChange={(d) => setLfo("dest", d)}
              options={[{ value: "Cutoff", label: "Cutoff" }, { value: "Pitch", label: "Pitch" }, { value: "Amp", label: "Amp" }, { value: "Pan", label: "Pan" }]} />
          </div>
        </ModuleCard>

        {/* FX */}
        <ModuleCard title="Effets" tag="FX CHAIN" accent="var(--ch6)">
          <div style={{ display: "flex", gap: 12, justifyContent: "space-around", flexWrap: "wrap" }}>
            <Knob value={preset.fx.drive} size={46} label="Drive" display={`${Math.round(preset.fx.drive * 100)}%`} color="var(--ch6)" onChange={(v) => setFx("drive", v)} />
            <Knob value={preset.fx.reverb} size={46} label="Reverb" display={`${Math.round(preset.fx.reverb * 100)}%`} color="var(--ch6)" onChange={(v) => setFx("reverb", v)} />
            <Knob value={preset.fx.delay} size={46} label="Delay" display={`${Math.round(preset.fx.delay * 100)}%`} color="var(--ch6)" onChange={(v) => setFx("delay", v)} />
            <Knob value={preset.fx.chorus} size={46} label="Chorus" display={`${Math.round(preset.fx.chorus * 100)}%`} color="var(--ch6)" onChange={(v) => setFx("chorus", v)} />
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
            {(["drive", "chorus", "delay", "reverb"] as const).map((n) => {
              const on = preset.fx[n] > 0.05;
              return (
                <div key={n} style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 9px", borderRadius: 20, background: on ? "rgba(255,111,176,0.1)" : "var(--inset)", border: `1px solid ${on ? "rgba(255,111,176,0.3)" : "var(--line)"}` }}>
                  <div style={{ width: 5, height: 5, borderRadius: 5, background: on ? "var(--ch6)" : "var(--text-faint)" }} />
                  <span style={{ fontSize: 10, fontWeight: 600, color: on ? "var(--text)" : "var(--text-dim)", textTransform: "capitalize" }}>{n}</span>
                </div>
              );
            })}
          </div>
        </ModuleCard>

        {/* VISUALIZER */}
        <ModuleCard title="Visualiseur" tag="LIVE" style={{ gridColumn: "span 2" }}>
          <div style={{ display: "flex", gap: 14 }}>
            <div style={{ flex: 1 }}>
              <div className="flbl" style={{ marginBottom: 6 }}>Oscilloscope</div>
              <div style={{ background: "var(--inset)", borderRadius: 8, border: "1px solid var(--line-2)", padding: "8px 10px", boxShadow: "var(--sh-inset)" }}>
                <Scope w={300} h={92} />
              </div>
            </div>
            <div style={{ flex: 1 }}>
              <div className="flbl" style={{ marginBottom: 6 }}>Spectre</div>
              <div style={{ background: "var(--inset)", borderRadius: 8, border: "1px solid var(--line-2)", padding: "8px 10px", boxShadow: "var(--sh-inset)" }}>
                <Spectrum w={300} h={92} bars={48} />
              </div>
            </div>
          </div>
        </ModuleCard>

      </div>

      {/* KEYBOARD */}
      <div className="panel" style={{ padding: 14, marginTop: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <span className="flbl">Clavier</span>
          <div className="tp-divider" style={{ height: 20 }} />
          <span className="flbl" style={{ color: "var(--text-dim)" }}>q z s e d f t g y h u j k o l</span>
          <div style={{ flex: 1 }} />
          <span className="mono" style={{ fontSize: 10, color: "var(--text-dim)" }}>C2 – C7</span>
        </div>
        <Keyboard octaves={5} startOct={2} keyboardOct={4} height={150} onLabel />
      </div>
    </div>
  );
}

function fmtHz(hz: number) {
  return hz >= 1000 ? `${(hz / 1000).toFixed(1)}kHz` : `${Math.round(hz)}Hz`;
}
function fmtMs(sec: number) {
  return sec >= 1 ? `${sec.toFixed(2)}s` : `${Math.round(sec * 1000)}ms`;
}
