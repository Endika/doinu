import { KEYBOARD_HIGH, KEYBOARD_LOW, keyRect } from './keyboard-layout'

export interface GeometryConfig {
  hitLineY: number
  pxPerMs: number
}

/**
 * Vertical pixel position of a falling note's leading edge.
 * At startMs === nowMs the note sits exactly on the hit line; future notes
 * (startMs > nowMs) are above it (smaller y), past notes below (larger y).
 */
export function noteY(target: { startMs: number }, nowMs: number, cfg: GeometryConfig): number {
  return cfg.hitLineY - (target.startMs - nowMs) * cfg.pxPerMs
}

/** Bar pixel height for a note duration. */
export function barHeight(durMs: number, pxPerMs: number): number {
  return Math.max(2, durMs * pxPerMs)
}

interface BarRect {
  x: number
  width: number
}

/**
 * Pure x/width layout for a falling-note bar: centred over the REAL piano key it
 * belongs to (shared `keyRect` layout), so notes line up with the keyboard below.
 */
export function barRect(
  midi: number,
  canvasWidth: number,
  low = KEYBOARD_LOW,
  high = KEYBOARD_HIGH,
): BarRect {
  const k = keyRect(midi, canvasWidth, low, high)
  if (!k) return { x: 0, width: 0 }
  const width = Math.max(2, k.width * 0.7)
  const x = k.x + (k.width - width) / 2
  return { x, width }
}

/** False once a bar lies entirely above or below the canvas. */
export function isBarVisible(topY: number, bottomY: number, canvasHeight: number): boolean {
  return bottomY >= 0 && topY <= canvasHeight
}

/** Corner radius of a bar: at most 6 px and never more than half its width or height. */
export function barCornerRadius(width: number, height: number): number {
  return Math.max(0, Math.min(6, width / 2, height / 2))
}

export interface FingerPlacement {
  centreY: number
  size: number
}

/**
 * Where the finger number rides on a bar, or null when it must not be drawn.
 * It sits just above the leading edge: that keeps the number next to the key it
 * belongs to, and on screen as soon as the note enters (on a tall tablet display
 * a long bar's centre is still far above the viewport). Once the bar has almost
 * left through the hit line the number goes with it, rather than floating over
 * the keyboard edge; a bar too narrow for a legible digit gets none.
 */
export function fingerPlacement(
  bar: { width: number; height: number; topY: number; bottomY: number },
  canvasHeight: number,
): FingerPlacement | null {
  const size = Math.min(bar.width * 0.95, Math.max(12, bar.height * 0.8), 28)
  if (size < 10) return null
  const centreY = Math.min(bar.bottomY - size * 0.75, canvasHeight - size * 0.75)
  if (centreY <= size * 0.5 || centreY < bar.topY + size * 0.5) return null
  return { centreY, size }
}
