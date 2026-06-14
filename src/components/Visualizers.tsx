/* ============================================================
   Scope (oscilloscope) + Spectrum — live, fed by the engine's
   Tone.Analyser. Fall back to a gentle idle wave when audio
   hasn't started so the panels still look alive.
   ============================================================ */
import { useEffect, useRef } from "react";
import { engine } from "../audio/engine";

function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#2fe6ff";
}

export function Scope({ w = 240, h = 90, color = "var(--accent)" }: { w?: number; h?: number; color?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);
    const stroke = color.startsWith("var") ? cssVar("--accent") : color;
    let raf = 0;
    let phase = 0;
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(120,160,200,0.12)";
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      const data = engine.getWaveform();
      ctx.beginPath();
      if (data) {
        const N = data.length;
        for (let i = 0; i < N; i++) {
          const x = (i / N) * w;
          const y = h / 2 + data[i] * h * 0.45;
          i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
      } else {
        phase += 0.05;
        for (let i = 0; i <= 120; i++) {
          const x = (i / 120) * w;
          const t = (i / 120) * Math.PI * 6;
          const y = h / 2 + Math.sin(t + phase) * h * 0.22 * Math.sin((i / 120) * Math.PI);
          i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.8;
      ctx.shadowColor = stroke;
      ctx.shadowBlur = 6;
      ctx.stroke();
      ctx.shadowBlur = 0;
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [w, h, color]);
  return <canvas ref={ref} style={{ width: w, height: h, display: "block" }} />;
}

export function Spectrum({ w = 240, h = 90, bars = 48 }: { w?: number; h?: number; bars?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);
    const cyan = cssVar("--accent");
    const violet = cssVar("--violet");
    let raf = 0;
    let seed = 0;
    const gap = 2;
    const bw = (w - gap * (bars - 1)) / bars;
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const data = engine.getSpectrum();
      seed += 0.04;
      for (let i = 0; i < bars; i++) {
        let v: number;
        if (data) {
          const idx = Math.min(data.length - 1, Math.floor((i / bars) * data.length));
          v = Math.max(0, Math.min(1, (data[idx] + 100) / 80));
        } else {
          const base = Math.exp((-i / bars) * 2.2);
          v = Math.max(0.04, base * (0.4 + 0.4 * Math.abs(Math.sin(i * 0.7 + seed))));
        }
        const bh = v * h;
        const x = i * (bw + gap);
        ctx.fillStyle = i / bars > 0.7 ? violet : cyan;
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 5;
        ctx.fillRect(x, h - bh, bw, bh);
      }
      ctx.shadowBlur = 0;
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [w, h, bars]);
  return <canvas ref={ref} style={{ width: w, height: h, display: "block" }} />;
}
