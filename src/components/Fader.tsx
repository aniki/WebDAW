/* ============================================================
   Fader (vertical) + HFader (horizontal) — interactive.
   ============================================================ */
import { useDragValue } from "./useDragValue";

interface FaderProps {
  value?: number; // 0..1
  height?: number;
  label?: string;
  display?: string;
  onChange?: (v: number) => void;
  onReset?: () => void;
}

export function Fader({ value = 0.7, height = 130, label, display, onChange, onReset }: FaderProps) {
  const pct = value * 100;
  const drag = useDragValue({ value, onChange: onChange ?? (() => {}), sensitivity: height, onReset });
  const interactive = !!onChange;
  return (
    <div className="fader">
      <div className="fader-track" style={{ height, cursor: interactive ? "ns-resize" : "default" }} {...(interactive ? drag : {})}>
        <div className="fader-fill" style={{ height: pct + "%" }} />
        <div className="fader-handle" style={{ bottom: `calc(${pct}% - 8px)` }} />
      </div>
      {display !== undefined && <div className="knob-val">{display}</div>}
      {label && <div className="knob-lbl">{label}</div>}
    </div>
  );
}

interface HFaderProps {
  value: number; // 0..1
  color?: string;
  onChange?: (v: number) => void;
}

export function HFader({ value, color = "var(--accent)", onChange }: HFaderProps) {
  const pct = value * 100;
  const drag = useDragValue({ value, onChange: onChange ?? (() => {}), axis: "x", sensitivity: 160 });
  const interactive = !!onChange;
  return (
    <div className="hfader" {...(interactive ? drag : {})}>
      <div className="hfader-fill" style={{ width: `${pct}%`, background: `linear-gradient(90deg, color-mix(in srgb, ${color} 22%, transparent), ${color})` }} />
      <div className="hfader-handle" style={{ left: `calc(${pct}% - 5px)`, borderColor: color }} />
    </div>
  );
}
