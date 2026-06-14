/* ============================================================
   WEBSYNTH — icon set (thin neon strokes). Ported from the
   design bundle's `I` object.
   ============================================================ */
import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

export const I = {
  logo: (p: P) => (
    <svg viewBox="0 0 24 24" fill="none" {...p}>
      <path d="M2 12h3l2-7 3 16 3-13 2 9 2-5h5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  seq: (p: P) => (
    <svg viewBox="0 0 24 24" fill="none" {...p}>
      <rect x="3" y="4" width="18" height="4" rx="1" stroke="currentColor" strokeWidth="1.6" />
      <rect x="3" y="10" width="18" height="4" rx="1" stroke="currentColor" strokeWidth="1.6" />
      <rect x="3" y="16" width="18" height="4" rx="1" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="7" cy="6" r="1" fill="currentColor" /><circle cx="14" cy="12" r="1" fill="currentColor" /><circle cx="10" cy="18" r="1" fill="currentColor" />
    </svg>
  ),
  synth: (p: P) => (
    <svg viewBox="0 0 24 24" fill="none" {...p}>
      <path d="M2 12c2 0 2-6 4-6s2 12 4 12 2-9 4-9 2 3 4 3h2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  drum: (p: P) => (
    <svg viewBox="0 0 24 24" fill="none" {...p}>
      <ellipse cx="12" cy="7" rx="8" ry="3" stroke="currentColor" strokeWidth="1.6" />
      <path d="M4 7v8c0 1.7 3.6 3 8 3s8-1.3 8-3V7" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  ),
  piano: (p: P) => (
    <svg viewBox="0 0 24 24" fill="none" {...p}>
      <rect x="3" y="5" width="18" height="14" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M9 5v9M15 5v9M3 14h18" stroke="currentColor" strokeWidth="1.3" />
      <rect x="7" y="5" width="2.4" height="6" rx=".6" fill="currentColor" />
      <rect x="13.6" y="5" width="2.4" height="6" rx=".6" fill="currentColor" />
    </svg>
  ),
  pads: (p: P) => (
    <svg viewBox="0 0 24 24" fill="none" {...p}>
      {[4, 13].map((y) => [4, 13].map((x) => (<rect key={x + "-" + y} x={x} y={y} width="7" height="7" rx="1.6" stroke="currentColor" strokeWidth="1.6" />)))}
    </svg>
  ),
  gear: (p: P) => (
    <svg viewBox="0 0 24 24" fill="none" {...p}>
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 2v3M12 19v3M22 12h-3M5 12H2M19 5l-2 2M7 17l-2 2M19 19l-2-2M7 7L5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  play: (p: P) => (<svg viewBox="0 0 24 24" {...p}><path d="M7 4.5v15l13-7.5z" fill="currentColor" /></svg>),
  stop: (p: P) => (<svg viewBox="0 0 24 24" {...p}><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" /></svg>),
  rec: (p: P) => (<svg viewBox="0 0 24 24" {...p}><circle cx="12" cy="12" r="6" fill="currentColor" /></svg>),
  loop: (p: P) => (<svg viewBox="0 0 24 24" fill="none" {...p}><path d="M4 9a5 5 0 015-5h7l-2-2m2 2l-2 2M20 15a5 5 0 01-5 5H8l2 2m-2-2l2-2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  metro: (p: P) => (<svg viewBox="0 0 24 24" fill="none" {...p}><path d="M9 4h6l3 16H6L9 4z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><path d="M12 8l4 9M7 15h10" stroke="currentColor" strokeWidth="1.4" /></svg>),
  caret: (p: P) => (<svg viewBox="0 0 24 24" fill="none" {...p}><path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  save: (p: P) => (<svg viewBox="0 0 24 24" fill="none" {...p}><path d="M5 4h11l3 3v13H5z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><path d="M8 4v5h7M8 14h8" stroke="currentColor" strokeWidth="1.5" /></svg>),
  power: (p: P) => (<svg viewBox="0 0 24 24" fill="none" {...p}><path d="M12 3v8M6.5 7a8 8 0 1011 0" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>),
  plus: (p: P) => (<svg viewBox="0 0 24 24" fill="none" {...p}><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>),
  wave_sine: (p: P) => (<svg viewBox="0 0 28 16" fill="none" {...p}><path d="M1 8c3-9 6-9 9 0s6 9 9 0 6-9 8 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>),
  wave_saw: (p: P) => (<svg viewBox="0 0 28 16" fill="none" {...p}><path d="M1 13L8 3v10L15 3v10L22 3v10l5-4" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" /></svg>),
  wave_sqr: (p: P) => (<svg viewBox="0 0 28 16" fill="none" {...p}><path d="M1 12V4h6v8h6V4h6v8h7" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" /></svg>),
  wave_tri: (p: P) => (<svg viewBox="0 0 28 16" fill="none" {...p}><path d="M1 12l5-8 5 8 5-8 5 8 5-5" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" /></svg>),
};

export type IconKey = keyof typeof I;
