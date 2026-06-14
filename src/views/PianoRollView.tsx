/* ============================================================
   VIEW — Piano Roll editor (synth tracks). Editable: click to add
   a note, click a note to remove, drag its right edge to resize,
   drag the velocity lane. Bound to the selected track's melody.
   ============================================================ */
import { useRef } from "react";
import { I } from "../components/icons";
import { useProjectStore } from "../state/projectStore";
import { useMeterStore } from "../state/meterStore";
import { midiToPitch, pitchToMidi, isBlackKey } from "../lib/pitch";
import { startAudio } from "../audio/useAudioSync";
import { engine } from "../audio/engine";
import type { Note } from "../state/types";

const STEPW = 34;
const ROWH = 15;
const MIDI_HI = 84; // C6
const MIDI_LO = 36; // C2
const ROWS = MIDI_HI - MIDI_LO + 1;

export function PianoRollView() {
  const trackId = useProjectStore((s) => s.selectedTrackId);
  const track = useProjectStore((s) => s.tracks.find((t) => t.id === trackId));
  const patternLen = useProjectStore((s) => s.settings.patternLen);
  const addNote = useProjectStore((s) => s.addNote);
  const removeNote = useProjectStore((s) => s.removeNote);
  const updateNote = useProjectStore((s) => s.updateNote);
  const backToRack = useProjectStore((s) => s.backToRack);
  const playhead = useMeterStore((s) => s.playhead);
  const gridRef = useRef<HTMLDivElement>(null);

  if (!track || track.content.type !== "synth") {
    return <EmptyState onBack={backToRack} />;
  }
  const notes = track.content.notes;
  const color = track.color;
  const gridW = patternLen * STEPW;
  const gridH = ROWS * ROWH;

  const rowOfMidi = (m: number) => MIDI_HI - m;

  const onGridPointerDown = async (e: React.PointerEvent) => {
    if (e.target !== gridRef.current) return;
    const rect = gridRef.current!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const start = Math.max(0, Math.min(patternLen - 1, Math.floor(x / STEPW)));
    const midi = MIDI_HI - Math.floor(y / ROWH);
    const pitch = midiToPitch(midi);
    await startAudio();
    engine.trackNoteOn(track.id, pitch);
    addNote(track.id, { pitch, start, length: 1, velocity: 0.85 });
    const up = () => {
      engine.trackNoteOff(track.id, pitch);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointerup", up);
  };

  const startDrag = async (e: React.PointerEvent, n: Note) => {
    e.stopPropagation();
    await startAudio();
    engine.trackNoteOn(track.id, n.pitch);
    const startX = e.clientX;
    const startY = e.clientY;
    const origStart = n.start;
    const origMidi = pitchToMidi(n.pitch);
    let dragged = false;

    let currentPitch = n.pitch;
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!dragged && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) dragged = true;
      if (!dragged) return;
      const newStart = Math.max(0, Math.min(patternLen - n.length, origStart + Math.round(dx / STEPW)));
      const newMidi = Math.max(MIDI_LO, Math.min(MIDI_HI, origMidi - Math.round(dy / ROWH)));
      const newPitch = midiToPitch(newMidi);
      if (newPitch !== currentPitch) {
        engine.trackNoteOff(track.id, currentPitch);
        engine.trackNoteOn(track.id, newPitch);
        currentPitch = newPitch;
      }
      updateNote(track.id, n.id, { start: newStart, pitch: newPitch });
    };
    const up = () => {
      engine.trackNoteOff(track.id, currentPitch);
      if (!dragged) removeNote(track.id, n.id);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const startResize = (e: React.PointerEvent, n: Note) => {
    e.stopPropagation();
    e.preventDefault();
    const rect = gridRef.current!.getBoundingClientRect();
    const move = (ev: PointerEvent) => {
      const x = ev.clientX - rect.left;
      const len = Math.max(1, Math.min(patternLen - n.start, Math.round(x / STEPW) - n.start));
      updateNote(track.id, n.id, { length: len });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const setVel = (e: React.PointerEvent, n: Note) => {
    e.stopPropagation();
    const lane = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
    const apply = (clientY: number) => {
      const v = Math.max(0.05, Math.min(1, 1 - (clientY - lane.top) / lane.height));
      updateNote(track.id, n.id, { velocity: v });
    };
    apply(e.clientY);
    const move = (ev: PointerEvent) => apply(ev.clientY);
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  return (
    <div>
      <div className="view-head">
        <button className="chip" onClick={backToRack}><I.caret width="13" height="13" style={{ transform: "rotate(90deg)" }} />Rack</button>
        <div>
          <div className="view-title">Piano Roll</div>
          <div className="view-sub">{track.name} · clic = ajouter · clic sur note = supprimer · bord droit = durée</div>
        </div>
        <div style={{ flex: 1 }} />
        <div className="chip"><span className="flbl" style={{ color: "var(--text-dim)" }}>Snap</span> 1/16</div>
        <div className="readout"><span className="lbl">Notes</span><span className="val sm mono">{notes.length}</span></div>
      </div>

      <div className="panel" style={{ overflow: "hidden" }}>
        <div style={{ display: "flex", maxHeight: 460, overflow: "auto" }}>
          {/* keys */}
          <div style={{ width: 52, flexShrink: 0, position: "sticky", left: 0, zIndex: 3, background: "var(--bg-1)", borderRight: "1px solid var(--line-2)" }}>
            {Array.from({ length: ROWS }).map((_, i) => {
              const midi = MIDI_HI - i;
              const pitch = midiToPitch(midi);
              const black = isBlackKey(midi);
              const isC = midi % 12 === 0;
              const onDown = async (e: React.PointerEvent) => {
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                await startAudio();
                engine.trackNoteOn(track.id, pitch);
              };
              const onUp = () => engine.trackNoteOff(track.id, pitch);
              return (
                <div key={i}
                  onPointerDown={onDown}
                  onPointerUp={onUp}
                  onPointerLeave={onUp}
                  style={{ height: ROWH, display: "flex", alignItems: "center", justifyContent: "flex-end", paddingRight: 6,
                    cursor: "pointer", userSelect: "none", touchAction: "none",
                    background: black ? "linear-gradient(90deg, #0a0f18, #11161f)" : "linear-gradient(90deg, #cdd6e2, #e9eef5)",
                    borderBottom: isC ? "1px solid rgba(47,230,255,0.25)" : "1px solid rgba(0,0,0,0.25)" }}>
                  {isC && <span className="mono" style={{ fontSize: 8, fontWeight: 700, color: "#3a4658", pointerEvents: "none" }}>{pitch}</span>}
                </div>
              );
            })}
          </div>
          {/* grid */}
          <div ref={gridRef} onPointerDown={onGridPointerDown} style={{ position: "relative", width: gridW, height: gridH, flexShrink: 0, cursor: "crosshair",
            background: "linear-gradient(180deg, var(--inset), #060a11)" }}>
            {/* row stripes (decorative, click-through) */}
            {Array.from({ length: ROWS }).map((_, i) => {
              const midi = MIDI_HI - i;
              return <div key={i} style={{ position: "absolute", left: 0, right: 0, top: i * ROWH, height: ROWH, pointerEvents: "none",
                background: isBlackKey(midi) ? "rgba(120,160,200,0.045)" : "transparent",
                borderBottom: midi % 12 === 0 ? "1px solid rgba(47,230,255,0.14)" : "1px solid rgba(120,160,200,0.05)" }} />;
            })}
            {/* vertical grid */}
            {Array.from({ length: patternLen + 1 }).map((_, i) => (
              <div key={i} style={{ position: "absolute", top: 0, bottom: 0, left: i * STEPW, width: 1, pointerEvents: "none",
                background: i % 16 === 0 ? "rgba(47,230,255,0.22)" : i % 4 === 0 ? "rgba(120,160,200,0.16)" : "rgba(120,160,200,0.06)" }} />
            ))}
            {/* playhead */}
            {playhead >= 0 && <div style={{ position: "absolute", top: 0, bottom: 0, left: playhead * STEPW, width: 2, pointerEvents: "none", background: "rgba(255,255,255,0.6)", boxShadow: "0 0 8px rgba(255,255,255,0.5)", zIndex: 5 }} />}
            {/* notes */}
            {notes.map((n) => {
              const midi = pitchToMidi(n.pitch);
              const top = rowOfMidi(midi) * ROWH;
              if (top < 0 || top > gridH) return null;
              return (
                <div key={n.id}
                  onPointerDown={(e) => startDrag(e, n)}
                  style={{ position: "absolute", left: n.start * STEPW + 1, top: top + 1, width: n.length * STEPW - 2, height: ROWH - 2, borderRadius: 3,
                    background: `linear-gradient(180deg, color-mix(in srgb, ${color} ${55 + n.velocity * 30}%, #0a1420), color-mix(in srgb, ${color} 30%, #0a1420))`,
                    border: `1px solid ${color}`, boxShadow: `0 0 ${5 + n.velocity * 7}px color-mix(in srgb, ${color} 55%, transparent)`,
                    display: "flex", alignItems: "center", paddingLeft: 4, overflow: "hidden", cursor: "grab", userSelect: "none" }}>
                  <span style={{ fontSize: 8, color: "#eaf6ff", fontWeight: 600, opacity: 0.85, pointerEvents: "none" }}>{n.pitch}</span>
                  <div onPointerDown={(e) => startResize(e, n)} style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: 6, cursor: "ew-resize" }} />
                </div>
              );
            })}
          </div>
        </div>

        {/* velocity lane */}
        <div style={{ display: "flex", borderTop: "1px solid var(--line-2)", background: "var(--bg-1)" }}>
          <div style={{ width: 52, flexShrink: 0, borderRight: "1px solid var(--line-2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span className="flbl" style={{ fontSize: 8 }}>Vel</span>
          </div>
          <div style={{ position: "relative", height: 64, width: gridW, overflow: "hidden" }}>
            {notes.map((n) => (
              <div key={n.id} onPointerDown={(e) => setVel(e, n)} title={`${Math.round(n.velocity * 127)}`}
                style={{ position: "absolute", left: n.start * STEPW + 2, bottom: 0, width: STEPW - 4, height: n.velocity * 58, cursor: "ns-resize",
                  background: color, borderRadius: "2px 2px 0 0", boxShadow: `0 0 6px color-mix(in srgb, ${color} 55%, transparent)`, opacity: 0.85 }}>
                <div style={{ position: "absolute", top: -3, left: 0, right: 0, height: 4, background: color, borderRadius: 2 }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ onBack }: { onBack: () => void }) {
  return (
    <div>
      <div className="view-head">
        <button className="chip" onClick={onBack}><I.caret width="13" height="13" style={{ transform: "rotate(90deg)" }} />Rack</button>
        <div><div className="view-title">Piano Roll</div><div className="view-sub">Aucune piste synth sélectionnée</div></div>
      </div>
    </div>
  );
}
