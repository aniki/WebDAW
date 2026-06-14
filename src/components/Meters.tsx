/* ============================================================
   VUMeter (vertical segmented) + VUMeterH (horizontal).
   ============================================================ */

interface VUProps {
  level?: number;
  height?: number;
  segs?: number;
  width?: number;
}

export function VUMeter({ level = 0.6, height = 130, segs = 22, width = 9 }: VUProps) {
  const lit = Math.round(level * segs);
  return (
    <div style={{ display: "flex", flexDirection: "column-reverse", gap: 2, height, width, padding: 3, background: "var(--inset)", borderRadius: 5, border: "1px solid var(--line-2)", boxShadow: "var(--sh-inset)" }}>
      {Array.from({ length: segs }).map((_, i) => {
        const on = i < lit;
        let c = "var(--green)";
        if (i / segs > 0.62) c = "var(--cyan)";
        if (i / segs > 0.82) c = "var(--amber)";
        if (i / segs > 0.93) c = "var(--red)";
        return <div key={i} style={{ flex: 1, borderRadius: 1.5, background: on ? c : "rgba(120,160,200,0.08)", boxShadow: on ? `0 0 5px ${c}` : "none" }} />;
      })}
    </div>
  );
}

interface VUHProps {
  level?: number;
  width?: number;
  segs?: number;
}

export function VUMeterH({ level = 0.5, width = 110, segs = 18 }: VUHProps) {
  const lit = Math.round(level * segs);
  return (
    <div style={{ display: "flex", gap: 2, width, height: 7, padding: 1.5, background: "var(--inset)", borderRadius: 4, border: "1px solid var(--line-2)" }}>
      {Array.from({ length: segs }).map((_, i) => {
        const on = i < lit;
        let c = "var(--green)";
        if (i / segs > 0.66) c = "var(--cyan)";
        if (i / segs > 0.85) c = "var(--amber)";
        if (i / segs > 0.94) c = "var(--red)";
        return <div key={i} style={{ flex: 1, borderRadius: 1, background: on ? c : "rgba(120,160,200,0.08)", boxShadow: on ? `0 0 4px ${c}` : "none" }} />;
      })}
    </div>
  );
}
