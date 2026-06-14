/* ============================================================
   Keyboard — playable. Pointer + computer-keyboard (a w s e d ...).
   Triggers the engine's keyboard preview (selected preset).
   ============================================================ */
import { useEffect, useRef, useState } from "react";
import { engine } from "../audio/engine";
import { startAudio } from "../audio/useAudioSync";

const WHITE = ["C", "D", "E", "F", "G", "A", "B"];
const BLACK_AFTER: Record<number, string> = { 0: "C#", 1: "D#", 3: "F#", 4: "G#", 5: "A#" };

// computer keyboard → semitone offset from startOct C
// Uses e.code (physical key position) so it works on both QWERTY and AZERTY
const KEYMAP: Record<string, number> = {
  KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7, KeyY: 8, KeyH: 9, KeyU: 10, KeyJ: 11, KeyK: 12, KeyO: 13, KeyL: 14,
};

interface KeyboardProps {
  octaves?: number;
  startOct?: number;
  keyboardOct?: number; // octave where computer keyboard mapping starts (defaults to startOct)
  height?: number;
  onLabel?: boolean;
}

export function Keyboard({ octaves = 3, startOct = 3, keyboardOct, height = 96, onLabel = false }: KeyboardProps) {
  const kbOct = keyboardOct ?? startOct;
  const [active, setActive] = useState<Set<string>>(new Set());
  const downRef = useRef<Set<string>>(new Set());

  const press = useCallbackSafe(async (note: string) => {
    if (downRef.current.has(note)) return;
    downRef.current.add(note);
    setActive(new Set(downRef.current));
    await startAudio();
    engine.noteOn(note, 0.9);
  });
  const release = useCallbackSafe((note: string) => {
    if (!downRef.current.has(note)) return;
    downRef.current.delete(note);
    setActive(new Set(downRef.current));
    engine.noteOff(note);
  });

  // computer keyboard
  useEffect(() => {
    const noteFor = (off: number) => {
      const all = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
      const oct = kbOct + Math.floor(off / 12);
      return all[((off % 12) + 12) % 12] + oct;
    };
    const down = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const off = KEYMAP[e.code];
      if (off === undefined) return;
      press(noteFor(off));
    };
    const up = (e: KeyboardEvent) => {
      const off = KEYMAP[e.code];
      if (off === undefined) return;
      release(noteFor(off));
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [startOct, press, release]);

  const whiteKeys: { note: string }[] = [];
  for (let o = 0; o < octaves; o++) for (let n = 0; n < 7; n++) whiteKeys.push({ note: WHITE[n] + (startOct + o) });
  const totalW = whiteKeys.length;

  return (
    <div style={{ position: "relative", height, display: "flex", borderRadius: 6, overflow: "hidden", border: "1px solid var(--line-2)", boxShadow: "var(--sh-inset)", background: "#05080e", touchAction: "none" }}>
      {whiteKeys.map((k, i) => {
        const isAct = active.has(k.note);
        return (
          <div
            key={i}
            onPointerDown={() => press(k.note)}
            onPointerUp={() => release(k.note)}
            onPointerLeave={() => release(k.note)}
            style={{
              flex: 1, position: "relative", cursor: "pointer",
              background: isAct ? "linear-gradient(180deg, color-mix(in srgb, var(--accent) 45%, #fff), var(--accent))" : "linear-gradient(180deg, #e8eef6, #b9c4d2)",
              borderRight: "1px solid #1a2230",
              boxShadow: isAct ? "0 0 16px var(--accent-glow)" : "none",
              display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: 6,
            }}
          >
            {onLabel && k.note.startsWith("C") && <span style={{ fontSize: 8, color: "#48566a", fontFamily: "var(--mono)", fontWeight: 600 }}>{k.note}</span>}
          </div>
        );
      })}
      {(() => {
        const blacks: React.ReactElement[] = [];
        for (let o = 0; o < octaves; o++) {
          [0, 1, 3, 4, 5].forEach((n) => {
            const pos = (o * 7 + n + 1) / totalW;
            const note = BLACK_AFTER[n] + (startOct + o);
            const isAct = active.has(note);
            blacks.push(
              <div
                key={note}
                onPointerDown={(e) => { e.stopPropagation(); press(note); }}
                onPointerUp={(e) => { e.stopPropagation(); release(note); }}
                onPointerLeave={() => release(note)}
                style={{
                  position: "absolute", top: 0, height: height * 0.62, cursor: "pointer",
                  width: `${(100 / totalW) * 0.62}%`, left: `calc(${pos * 100}% - ${(100 / totalW) * 0.31}%)`,
                  background: isAct ? "linear-gradient(180deg, var(--accent), var(--cyan-deep))" : "linear-gradient(180deg, #2a3344, #0c121c)",
                  border: "1px solid #05080e", borderRadius: "0 0 3px 3px",
                  boxShadow: isAct ? "0 0 14px var(--accent-glow)" : "0 3px 5px rgba(0,0,0,0.6)", zIndex: 2,
                }}
              />,
            );
          });
        }
        return blacks;
      })()}
    </div>
  );
}

// tiny helper to keep stable callbacks without bringing in extra deps
function useCallbackSafe<T extends (...args: never[]) => unknown>(fn: T): T {
  const ref = useRef(fn);
  ref.current = fn;
  return useRef(((...args: never[]) => ref.current(...args)) as T).current;
}
