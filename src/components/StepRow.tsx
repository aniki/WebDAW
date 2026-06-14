/* ============================================================
   StepRow — 16 (or N) clickable step cells with playhead.
   ============================================================ */

interface StepRowProps {
  pattern: number[];
  color?: string;
  playhead?: number;
  h?: number;
  gap?: number;
  onToggle?: (i: number) => void;
}

export function StepRow({ pattern, color = "var(--accent)", playhead = -1, h = 30, gap = 5, onToggle }: StepRowProps) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${pattern.length}, 1fr)`, gap }}>
      {pattern.map((on, i) => {
        const beat = i % 4 === 0;
        const isOn = on > 0;
        return (
          <div
            key={i}
            onPointerDown={onToggle ? () => onToggle(i) : undefined}
            className={"step" + (beat ? " beat" : "") + (isOn ? " on" : "") + (i === playhead ? " playhead" : "")}
            style={{
              height: h,
              ...(isOn
                ? {
                    background: `linear-gradient(180deg, ${color}, color-mix(in srgb, ${color} 55%, #06121a))`,
                    borderColor: color,
                    boxShadow: `0 0 12px color-mix(in srgb, ${color} 60%, transparent), inset 0 1px 2px rgba(255,255,255,0.45)`,
                  }
                : {}),
            }}
          />
        );
      })}
    </div>
  );
}
