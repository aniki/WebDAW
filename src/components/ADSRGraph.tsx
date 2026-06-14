/* ============================================================
   ADSRGraph — envelope curve. Ported from the design bundle.
   ============================================================ */
import { useId } from "react";

interface ADSRProps {
  a?: number;
  d?: number;
  s?: number;
  r?: number;
  w?: number;
  h?: number;
  color?: string;
}

export function ADSRGraph({ a = 0.2, d = 0.3, s = 0.55, r = 0.4, w = 220, h = 84, color = "var(--accent)" }: ADSRProps) {
  const uid = useId();
  const pad = 4;
  const W = w - pad * 2, H = h - pad * 2;
  const ax = a * 0.28 * W;
  const dx = ax + d * 0.24 * W;
  const sx = dx + 0.22 * W;
  const rx = sx + r * 0.26 * W;
  const sy = pad + (1 - s) * H;
  const pts = `${pad},${pad + H} ${pad + ax},${pad} ${pad + dx},${sy} ${pad + sx},${sy} ${pad + rx},${pad + H}`;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: "block" }}>
      <defs>
        <linearGradient id={"adsr" + uid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.32" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <polygon points={`${pad},${pad + H} ${pts} ${pad + rx},${pad + H}`} fill={`url(#adsr${uid})`} />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 4px ${color})` }} />
      {[[pad + ax, pad], [pad + dx, sy], [pad + sx, sy], [pad + rx, pad + H]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2.6" fill="#0a111c" stroke={color} strokeWidth="1.5" />
      ))}
    </svg>
  );
}
