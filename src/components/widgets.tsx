/* ============================================================
   Small shared UI widgets: Segmented, Toggle.
   ============================================================ */
import type { ReactNode } from "react";

interface SegProps<T extends string> {
  options: { value: T; label: ReactNode }[];
  value: T;
  onChange?: (v: T) => void;
  fill?: boolean;
  style?: React.CSSProperties;
}

export function Segmented<T extends string>({ options, value, onChange, fill, style }: SegProps<T>) {
  return (
    <div className="seg" style={style}>
      {options.map((o) => (
        <button
          key={o.value}
          className={value === o.value ? "active" : ""}
          style={fill ? { flex: 1 } : undefined}
          onClick={() => onChange?.(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ on, onChange }: { on: boolean; onChange?: (v: boolean) => void }) {
  return (
    <div
      onClick={() => onChange?.(!on)}
      style={{
        width: 40, height: 22, borderRadius: 12, padding: 2, cursor: "pointer",
        background: on ? "linear-gradient(90deg, var(--cyan-deep), var(--accent))" : "var(--inset)",
        border: `1px solid ${on ? "var(--accent)" : "var(--line-2)"}`,
        boxShadow: on ? "0 0 10px var(--accent-glow-soft)" : "var(--sh-inset)",
        display: "flex", justifyContent: on ? "flex-end" : "flex-start", transition: "all .15s",
      }}
    >
      <div style={{ width: 16, height: 16, borderRadius: "50%", background: on ? "#eaf6ff" : "#3a4658", boxShadow: on ? "0 0 6px rgba(255,255,255,0.6)" : "none" }} />
    </div>
  );
}
