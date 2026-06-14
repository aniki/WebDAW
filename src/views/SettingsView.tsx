/* ============================================================
   VIEW — Global Settings. Wired to the store.
   ============================================================ */
import type { ReactNode } from "react";
import { I } from "../components/icons";
import { Knob } from "../components/Knob";
import { Fader } from "../components/Fader";
import { VUMeterH } from "../components/Meters";
import { Segmented, Toggle } from "../components/widgets";
import { useProjectStore } from "../state/projectStore";
import { useMeterStore } from "../state/meterStore";
import type { AccentId, SignatureId } from "../state/types";

const ACCENTS: { id: AccentId; color: string }[] = [
  { id: "cyan", color: "var(--cyan)" }, { id: "violet", color: "var(--violet)" }, { id: "mint", color: "var(--mint)" }, { id: "amber", color: "var(--amber)" }, { id: "pink", color: "var(--pink)" },
];
const KEYS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

function Row({ label, sub, children }: { label: string; sub?: string; children: ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 0", borderBottom: "1px solid var(--line)" }}>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{label}</div>
        {sub && <div style={{ fontSize: 11, color: "var(--text-dim)", marginTop: 2 }}>{sub}</div>}
      </div>
      {children}
    </div>
  );
}

export function SettingsView() {
  const { bpm, swing, signature, metronome } = useProjectStore((s) => s.transport);
  const setBpm = useProjectStore((s) => s.setBpm);
  const setSwing = useProjectStore((s) => s.setSwing);
  const setSignature = useProjectStore((s) => s.setSignature);
  const toggleMetronome = useProjectStore((s) => s.toggleMetronome);
  const master = useProjectStore((s) => s.master);
  const setMaster = useProjectStore((s) => s.setMaster);
  const settings = useProjectStore((s) => s.settings);
  const setSettings = useProjectStore((s) => s.setSettings);
  const setAccent = useProjectStore((s) => s.setAccent);
  const masterL = useMeterStore((s) => s.masterL);
  const masterR = useMeterStore((s) => s.masterR);

  const cycleKey = (dir: number) => {
    const i = KEYS.indexOf(settings.key);
    setSettings({ key: KEYS[(i + dir + KEYS.length) % KEYS.length] });
  };

  return (
    <div>
      <div className="view-head">
        <div>
          <div className="view-title">Réglages généraux</div>
          <div className="view-sub">Transport, moteur audio & projet</div>
        </div>
      </div>

      <div className="settings-grid">
        {/* Transport & timing */}
        <div className="panel" style={{ padding: "6px 18px 16px" }}>
          <div className="settings-cap">Transport & Timing</div>
          <div style={{ display: "flex", gap: 22, alignItems: "center", padding: "16px 0", borderBottom: "1px solid var(--line)" }}>
            <Knob value={(bpm - 40) / 200} size={66} label="Tempo" display={`${bpm.toFixed(1)} BPM`} color="var(--cyan-bright)" onChange={(v) => setBpm(40 + v * 200)} />
            <Knob value={swing} size={52} label="Swing" display={`${Math.round(swing * 100)}%`} onChange={setSwing} />
            <div style={{ flex: 1 }} />
            <div>
              <div className="flbl" style={{ marginBottom: 7 }}>Signature</div>
              <Segmented<SignatureId> value={signature} onChange={setSignature} options={[{ value: "4/4", label: "4/4" }, { value: "3/4", label: "3/4" }, { value: "6/8", label: "6/8" }]} />
            </div>
          </div>
          <Row label="Métronome" sub="Clic pendant la lecture"><Toggle on={metronome} onChange={toggleMetronome} /></Row>
          <Row label="Count-in" sub="Pré-décompte avant enregistrement">
            <Segmented value={settings.countIn} onChange={(v) => setSettings({ countIn: v })} options={[{ value: "Off", label: "Off" }, { value: "1 bar", label: "1 bar" }, { value: "2 bars", label: "2 bars" }]} />
          </Row>
          <Row label="Quantize global" sub="Aimantation des notes">
            <div className="chip">{settings.globalQuantize} <span className="caret"><I.caret width="11" height="11" /></span></div>
          </Row>
        </div>

        {/* Master output */}
        <div className="panel" style={{ padding: "6px 18px 16px" }}>
          <div className="settings-cap">Master Output</div>
          <div style={{ display: "flex", gap: 18, alignItems: "center", padding: "16px 0", borderBottom: "1px solid var(--line)" }}>
            <Knob value={(master.masterDb + 24) / 30} size={66} label="Master" display={`${master.masterDb.toFixed(1)} dB`} color="var(--cyan-bright)" onChange={(v) => setMaster({ masterDb: Math.round((v * 30 - 24) * 10) / 10 })} />
            <Fader value={0.82} height={92} label="Limiter" display="-0.3" />
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
              <span className="flbl">Sortie stéréo</span>
              <VUMeterH level={masterL} width={150} segs={24} />
              <VUMeterH level={masterR} width={150} segs={24} />
              <span className="mono" style={{ fontSize: 10, color: "var(--text-dim)" }}>Live master meter</span>
            </div>
          </div>
          <Row label="Limiteur master" sub="Protection contre l'écrêtage"><Toggle on={settings.limiterOn} onChange={(v) => setSettings({ limiterOn: v })} /></Row>
          <Row label="Dithering" sub="Lors de l'export 16-bit"><Toggle on={settings.dithering} onChange={(v) => setSettings({ dithering: v })} /></Row>
        </div>

        {/* Audio engine */}
        <div className="panel" style={{ padding: "6px 18px 16px" }}>
          <div className="settings-cap">Moteur Audio</div>
          <Row label="Périphérique de sortie">
            <div className="chip">Built-in · Web Audio <span className="caret"><I.caret width="11" height="11" /></span></div>
          </Row>
          <Row label="Fréquence d'échantillonnage">
            <Segmented value={settings.sampleRate} onChange={(v) => setSettings({ sampleRate: v })} options={[{ value: "44.1k", label: "44.1k" }, { value: "48 kHz", label: "48 kHz" }, { value: "96k", label: "96k" }]} />
          </Row>
          <Row label="Taille du buffer">
            <Segmented value={settings.bufferSize} onChange={(v) => setSettings({ bufferSize: v })} options={[{ value: "128", label: "128" }, { value: "256", label: "256" }, { value: "512", label: "512" }]} />
          </Row>
          <Row label="Latence" sub="Entrée + sortie">
            <span className="mono" style={{ fontSize: 13, color: "var(--accent)" }}>10.6 ms</span>
          </Row>
          <Row label="Charge CPU" sub="Moyenne sur 8 pistes">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 90, height: 7, borderRadius: 4, background: "var(--inset)", overflow: "hidden", border: "1px solid var(--line-2)" }}>
                <div style={{ width: "34%", height: "100%", background: "linear-gradient(90deg, var(--green), var(--cyan))", boxShadow: "0 0 8px var(--cyan-glow-soft)" }} />
              </div>
              <span className="mono" style={{ fontSize: 11, color: "var(--text-2)" }}>34%</span>
            </div>
          </Row>
        </div>

        {/* Project */}
        <div className="panel" style={{ padding: "6px 18px 16px" }}>
          <div className="settings-cap">Projet</div>
          <Row label="Tonalité du projet" sub="Pour le scale-lock & le piano roll">
            <div style={{ display: "flex", gap: 6 }}>
              <button className="chip" onClick={() => cycleKey(1)}>{settings.key} <span className="caret"><I.caret width="11" height="11" /></span></button>
              <button className="chip" onClick={() => setSettings({ scaleType: settings.scaleType === "Major" ? "Minor" : "Major" })}>{settings.scaleType} <span className="caret"><I.caret width="11" height="11" /></span></button>
            </div>
          </Row>
          <Row label="Accordage de référence">
            <Segmented value={String(settings.tuningHz)} onChange={(v) => setSettings({ tuningHz: Number(v) as 432 | 440 | 444 })} options={[{ value: "432", label: "432" }, { value: "440", label: "440 Hz" }, { value: "444", label: "444" }]} />
          </Row>
          <Row label="Longueur du pattern">
            <Segmented value={String(settings.patternLen)} onChange={(v) => setSettings({ patternLen: Number(v) as 16 | 32 | 64 })} options={[{ value: "16", label: "16" }, { value: "32", label: "32" }, { value: "64", label: "64" }]} />
          </Row>
          <Row label="Scale-lock" sub="Contraindre les notes à la gamme"><Toggle on={settings.scaleLock} onChange={(v) => setSettings({ scaleLock: v })} /></Row>
          <Row label="Couleur d'accent" sub="Thème de l'interface">
            <div style={{ display: "flex", gap: 8 }}>
              {ACCENTS.map((a) => (
                <div key={a.id} onClick={() => setAccent(a.id)} style={{ width: 22, height: 22, borderRadius: 7, background: a.color, border: settings.accentColor === a.id ? "2px solid #fff" : "2px solid transparent", boxShadow: settings.accentColor === a.id ? `0 0 10px ${a.color}` : "none", cursor: "pointer" }} />
              ))}
            </div>
          </Row>
        </div>
      </div>
    </div>
  );
}
