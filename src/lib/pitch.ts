/* ============================================================
   Pitch helpers — note name <-> MIDI number.
   ============================================================ */
const NOTE_IDX: Record<string, number> = {
  C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11,
};
const IDX_NOTE = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export function pitchToMidi(p: string): number {
  const m = p.match(/^([A-G]#?)(-?\d+)$/);
  if (!m) return 60;
  return (parseInt(m[2], 10) + 1) * 12 + NOTE_IDX[m[1]];
}

export function midiToPitch(midi: number): string {
  const oct = Math.floor(midi / 12) - 1;
  return IDX_NOTE[((midi % 12) + 12) % 12] + oct;
}

export function isBlackKey(midi: number): boolean {
  return IDX_NOTE[((midi % 12) + 12) % 12].includes("#");
}
