/* ============================================================
   useDragValue — pointer/touch drag → normalized 0..1 value.
   Vertical drag by default (knobs, v-faders); horizontal opt-in.
   Works with mouse and touch (iPad) via Pointer Events.
   ============================================================ */
import { useCallback, useRef } from "react";

interface Options {
  value: number; // current 0..1
  onChange: (v: number) => void;
  axis?: "y" | "x";
  sensitivity?: number; // px for full 0..1 travel
  onReset?: () => void; // double-click / double-tap
}

export function useDragValue({ value, onChange, axis = "y", sensitivity = 200, onReset }: Options) {
  const start = useRef<{ pos: number; val: number } | null>(null);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      (e.target as Element).setPointerCapture?.(e.pointerId);
      start.current = { pos: axis === "y" ? e.clientY : e.clientX, val: value };
    },
    [axis, value],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!start.current) return;
      const cur = axis === "y" ? e.clientY : e.clientX;
      const delta = axis === "y" ? start.current.pos - cur : cur - start.current.pos;
      const next = Math.min(1, Math.max(0, start.current.val + delta / sensitivity));
      onChange(next);
    },
    [axis, sensitivity, onChange],
  );

  const onPointerUp = useCallback((e: React.PointerEvent) => {
    (e.target as Element).releasePointerCapture?.(e.pointerId);
    start.current = null;
  }, []);

  const onDoubleClick = useCallback(() => onReset?.(), [onReset]);

  return { onPointerDown, onPointerMove, onPointerUp, onDoubleClick };
}
