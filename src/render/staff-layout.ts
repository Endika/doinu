// Pitch class -> diatonic letter index (C=0..B=6); sharps map to their natural.
const LETTER_STEP = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6]

/**
 * Diatonic steps above the bottom treble line (E4 = 0); C4 = -2 (middle C, ledger).
 * Naturals only: sharps sit on their natural's position.
 */
export function staffStep(midi: number): number {
  const pc = ((midi % 12) + 12) % 12
  const octave = Math.floor(midi / 12) - 1
  const diatonic = octave * 7 + LETTER_STEP[pc]
  return diatonic - (4 * 7 + 2) // relative to E4 = octave 4, letter E (index 2)
}

export interface StaffLayout {
  /** Distance between adjacent staff lines. */
  gap: number
  midY: number
  /** Horizontal extent of the five lines. */
  x0: number
  x1: number
  lineWidth: number
  /** The five staff lines, bottom to top. */
  lineYs: number[]
  noteX: number
  noteY: number
  /** Ledger lines needed below the staff to reach the note, nearest the staff first. */
  ledgerYs: number[]
}

/** Where everything sits on a canvas of the given size for one note head at `targetMidi`. */
export function staffLayout(width: number, height: number, targetMidi: number): StaffLayout {
  const gap = Math.min(height * 0.07, 46)
  const midY = height * 0.5
  const bottomLineY = midY + gap * 2 // five lines span midY-2gap .. midY+2gap
  const x0 = width * 0.18
  const x1 = width * 0.82
  const step = staffStep(targetMidi)
  const stepY = (s: number): number => bottomLineY - s * (gap / 2)

  const ledgerYs: number[] = []
  // Middle C sits two steps below the bottom line.
  for (let s = -2; s >= step; s -= 2) ledgerYs.push(stepY(s))

  return {
    gap,
    midY,
    x0,
    x1,
    lineWidth: Math.max(2, gap * 0.06),
    lineYs: [0, 1, 2, 3, 4].map((i) => bottomLineY - i * gap),
    noteX: (x0 + x1) / 2,
    noteY: stepY(step),
    ledgerYs,
  }
}
