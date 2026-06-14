/* ============================================================
   Knob — luminous-arc rotary, interactive via vertical drag.
   Arc math ported from the design bundle.
   ============================================================ */
import { useId } from "react";
import { useDragValue } from "./useDragValue";

function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const a = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}
function arcPath(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const [x0, y0] = polar(cx, cy, r, a0);
  const [x1, y1] = polar(cx, cy, r, a1);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1}`;
}

interface KnobProps {
  value?: number; // 0..1
  label?: string;
  display?: string;
  size?: number;
  color?: string;
  bipolar?: boolean;
  onChange?: (v: number) => void;
  onReset?: () => void;
}

export function Knob({
  value = 0.5,
  label,
  display,
  size = 44,
  color = "var(--accent)",
  bipolar = false,
  onChange,
  onReset,
}: KnobProps) {
  const uid = useId();
  const A0 = -135, A1 = 135;
  const ang = A0 + value * (A1 - A0);
  const r = size / 2;
  const tr = r - 4;
  const [px, py] = polar(r, r, tr - 3, ang);
  const [ix, iy] = polar(r, r, tr - 9, ang);
  const fillFrom = bipolar ? 0 : A0;

  const drag = useDragValue({ value, onChange: onChange ?? (() => {}), onReset });
  const interactive = !!onChange;

  return (
    <div className="knob">
      <div
        className="knob-dial"
        style={{ width: size, height: size, cursor: interactive ? "ns-resize" : "default" }}
        {...(interactive ? drag : {})}
      >
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ overflow: "visible" }}>
          <defs>
            <radialGradient id={"kg" + uid} cx="50%" cy="38%" r="65%">
              <stop offset="0%" stopColor="#243044" />
              <stop offset="100%" stopColor="#0e1622" />
            </radialGradient>
          </defs>
          <path d={arcPath(r, r, tr, A0, A1)} stroke="rgba(120,160,200,0.18)" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d={arcPath(r, r, tr, fillFrom, ang)} stroke={color} strokeWidth="3" fill="none" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 4px ${color})` }} />
          <circle cx={r} cy={r} r={tr - 5} fill={`url(#kg${uid})`} stroke="rgba(140,194,236,0.18)" strokeWidth="1" />
          <line x1={ix} y1={iy} x2={px} y2={py} stroke={color} strokeWidth="2.4" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 3px ${color})` }} />
        </svg>
      </div>
      {label && <div className="knob-lbl">{label}</div>}
      {display !== undefined && <div className="knob-val">{display}</div>}
    </div>
  );
}
