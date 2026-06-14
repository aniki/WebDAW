/* ============================================================
   Channel Rack track previews:
   - MiniPianoRoll: reduced melody view for synth tracks
   - MiniBeatGrid: compact multi-voice grid for drum tracks
   ============================================================ */
import { pitchToMidi } from "../lib/pitch";
import type { DrumLane, Note } from "../state/types";

interface MiniRollProps {
  notes: Note[];
  steps: number; // pattern length
  color?: string;
  w?: number;
  h?: number;
}

export function MiniPianoRoll({ notes, steps, color = "var(--accent)", w = 420, h = 52 }: MiniRollProps) {
  const beats = steps / 4;
  let lo = 127, hi = 0;
  for (const n of notes) {
    const m = pitchToMidi(n.pitch);
    if (m < lo) lo = m;
    if (m > hi) hi = m;
  }
  if (notes.length === 0) { lo = 60; hi = 72; }
  const span = Math.max(6, hi - lo + 1); // at least an octave of headroom
  const pad = 3;
  const rowH = (h - pad * 2) / span;

  return (
    <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ display: "block", background: "var(--inset)", borderRadius: 6, border: "1px solid var(--line-2)" }}>
      {/* beat grid */}
      {Array.from({ length: beats + 1 }).map((_, i) => (
        <line key={i} x1={(i / beats) * w} y1={0} x2={(i / beats) * w} y2={h} stroke={i % 4 === 0 ? "rgba(47,230,255,0.18)" : "rgba(120,160,200,0.10)"} strokeWidth="1" />
      ))}
      {notes.map((n) => {
        const m = pitchToMidi(n.pitch);
        const x = (n.start / steps) * w;
        const ww = Math.max(2, (n.length / steps) * w - 1.5);
        const y = pad + (hi - m) * rowH;
        return (
          <rect key={n.id} x={x + 0.5} y={y} width={ww} height={Math.max(2, rowH - 1.5)} rx={1.5}
            fill={color} opacity={0.35 + n.velocity * 0.55}
            style={{ filter: `drop-shadow(0 0 3px ${color})` }} />
        );
      })}
    </svg>
  );
}

interface MiniGridProps {
  lanes: DrumLane[];
  steps: number;
  w?: number;
  h?: number;
}

export function MiniBeatGrid({ lanes, steps, w = 420, h = 52 }: MiniGridProps) {
  const rows = lanes.length;
  const pad = 3;
  const rowH = (h - pad * 2) / rows;
  const cellW = w / steps;
  return (
    <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ display: "block", background: "var(--inset)", borderRadius: 6, border: "1px solid var(--line-2)" }}>
      {Array.from({ length: steps / 4 + 1 }).map((_, i) => (
        <line key={i} x1={i * 4 * cellW} y1={0} x2={i * 4 * cellW} y2={h} stroke="rgba(120,160,200,0.10)" strokeWidth="1" />
      ))}
      {lanes.map((l, ri) =>
        l.steps.map((on, si) =>
          on ? (
            <rect key={l.id + si} x={si * cellW + 0.75} y={pad + ri * rowH + 0.75} width={Math.max(2, cellW - 1.5)} height={Math.max(2, rowH - 1.5)} rx={1.5}
              fill={l.color} opacity={l.mute ? 0.25 : 0.45 + (l.velocities[si] || 0.6) * 0.4}
              style={{ filter: `drop-shadow(0 0 2px ${l.color})` }} />
          ) : null,
        ),
      )}
    </svg>
  );
}
