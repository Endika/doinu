/** Pitch classes that correspond to black keys. */
const BLACK_PITCH_CLASSES = new Set<number>([1, 3, 6, 8, 10])

/** True if the given midi note is a black key. */
export function isBlackKey(midi: number): boolean {
  return BLACK_PITCH_CLASSES.has(((midi % 12) + 12) % 12)
}

/** Lowest and highest midi note on the drawn keyboard (C2..C7). */
export const KEYBOARD_LOW = 36
export const KEYBOARD_HIGH = 96

/** Black keys are drawn at this fraction of a white key's width and height. */
const BLACK_KEY_WIDTH = 0.6
const BLACK_KEY_HEIGHT = 0.6

/** Inclusive list of midi notes in the range. */
export function midiRange(low: number, high: number): number[] {
  const out: number[] = []
  for (let m = low; m <= high; m++) out.push(m)
  return out
}

/** Number of white keys in the inclusive midi range. */
export function whiteKeyCount(low: number, high: number): number {
  let n = 0
  for (let m = low; m <= high; m++) if (!isBlackKey(m)) n++
  return n
}

export interface KeyRect {
  x: number
  width: number
  isBlack: boolean
}

/**
 * On-screen rectangle of a piano key: white keys laid edge-to-edge, black keys
 * overlaid at 60% width between their neighbours. `Keyboard.draw` paints exactly
 * this layout and the falling-notes renderer lines up with it, so every note sits
 * over the real key it belongs to. Null if out of range, or for a black key with
 * no white key below it.
 */
export function keyRect(
  midi: number,
  canvasWidth: number,
  low = KEYBOARD_LOW,
  high = KEYBOARD_HIGH,
): KeyRect | null {
  if (midi < low || midi > high) return null
  const whiteWidth = canvasWidth / whiteKeyCount(low, high)
  const whitesBelow = whiteKeyCount(low, midi - 1)
  if (!isBlackKey(midi)) return { x: whitesBelow * whiteWidth, width: whiteWidth, isBlack: false }
  if (midi - 1 < low) return null
  const blackWidth = whiteWidth * BLACK_KEY_WIDTH
  // A black key sits on the border after the white key below it.
  return { x: whitesBelow * whiteWidth - blackWidth / 2, width: blackWidth, isBlack: true }
}

export interface KeyBounds extends KeyRect {
  midi: number
  height: number
}

/** A key's rectangle on a canvas of the given size; black keys only cover the top part. */
export function keyBounds(
  midi: number,
  width: number,
  height: number,
  low = KEYBOARD_LOW,
  high = KEYBOARD_HIGH,
): KeyBounds | null {
  const rect = keyRect(midi, width, low, high)
  if (!rect) return null
  return { midi, ...rect, height: rect.isBlack ? height * BLACK_KEY_HEIGHT : height }
}

/** Every drawable key in paint order: white keys first, so black keys overlay them. */
export function drawnKeys(
  width: number,
  height: number,
  low = KEYBOARD_LOW,
  high = KEYBOARD_HIGH,
): KeyBounds[] {
  const keys = midiRange(low, high)
    .map((midi) => keyBounds(midi, width, height, low, high))
    .filter((key): key is KeyBounds => key !== null)
  return [...keys.filter((key) => !key.isBlack), ...keys.filter((key) => key.isBlack)]
}

function covers(key: KeyBounds, x: number, y: number): boolean {
  return x >= key.x && x < key.x + key.width && y >= 0 && y < key.height
}

/**
 * The midi note under a 2D point on the drawn keyboard, or null if the point
 * misses every key. A point in the bottom band of a black-key column sits on the
 * white key that continues underneath; where keys overlap the black key, painted
 * last, wins.
 */
export function noteForKeyPoint(
  x: number,
  y: number,
  width: number,
  height: number,
  low = KEYBOARD_LOW,
  high = KEYBOARD_HIGH,
): number | null {
  const topmost = drawnKeys(width, height, low, high)
    .reverse()
    .find((key) => covers(key, x, y))
  return topmost ? topmost.midi : null
}
