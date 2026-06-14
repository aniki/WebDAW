/* ============================================================
   Pad — MPC-style pad. Ported from the design bundle.
   ============================================================ */

interface PadProps {
  label: string;
  sub?: string;
  active?: boolean;
  color?: string;
  glow?: number;
  big?: boolean;
  onTrigger?: () => void;
}

export function Pad({ label, sub, active = false, color = "var(--accent)", glow = 0, big = false, onTrigger }: PadProps) {
  return (
    <div
      onPointerDown={onTrigger}
      style={{
        position: "relative",
        borderRadius: 10,
        aspectRatio: "1",
        cursor: onTrigger ? "pointer" : "default",
        touchAction: "none",
        background: active
          ? `radial-gradient(120% 120% at 50% 0%, color-mix(in srgb, ${color} 60%, #0c1320), #0a111c)`
          : "linear-gradient(180deg, var(--raised), var(--panel))",
        border: `1px solid ${active ? color : "var(--line-2)"}`,
        boxShadow: active
          ? `0 0 ${14 + glow * 16}px color-mix(in srgb, ${color} ${40 + glow * 40}%, transparent), inset 0 1px 3px rgba(255,255,255,0.18)`
          : "var(--sh-1)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        padding: 9,
        transition: "all .1s",
      }}
    >
      {active && <div style={{ position: "absolute", top: 8, right: 8, width: 6, height: 6, borderRadius: 6, background: color, boxShadow: `0 0 8px ${color}` }} />}
      <div style={{ fontSize: big ? 13 : 11, fontWeight: 700, color: active ? "#eaf6ff" : "var(--text-2)", letterSpacing: ".02em" }}>{label}</div>
      {sub && <div style={{ fontSize: 8.5, color: active ? "color-mix(in srgb, " + color + " 70%, #fff)" : "var(--text-faint)", fontFamily: "var(--mono)", marginTop: 1 }}>{sub}</div>}
    </div>
  );
}
