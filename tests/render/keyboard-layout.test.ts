import { describe, it, expect } from 'vitest'
import {
  KEYBOARD_HIGH,
  KEYBOARD_LOW,
  drawnKeys,
  isBlackKey,
  keyBounds,
  keyRect,
  midiRange,
  noteForKeyPoint,
  whiteKeyCount,
} from '../../src/render/keyboard-layout'

describe('isBlackKey', () => {
  it('is true for the five black pitch classes', () => {
    expect([61, 63, 66, 68, 70].every(isBlackKey)).toBe(true)
  })
  it('is false for the seven white pitch classes', () => {
    expect([60, 62, 64, 65, 67, 69, 71].some(isBlackKey)).toBe(false)
  })
  it('wraps around the octave', () => {
    expect(isBlackKey(13)).toBe(true)
    expect(isBlackKey(12)).toBe(false)
  })
  it('handles negative notes', () => {
    expect(isBlackKey(-11)).toBe(true)
    expect(isBlackKey(-1)).toBe(false)
  })
})

describe('midiRange', () => {
  it('lists the notes inclusively, low to high', () => {
    expect(midiRange(60, 64)).toEqual([60, 61, 62, 63, 64])
  })
  it('is a single note when low equals high', () => {
    expect(midiRange(5, 5)).toEqual([5])
  })
  it('is empty when low is above high', () => {
    expect(midiRange(6, 5)).toEqual([])
  })
})

describe('whiteKeyCount', () => {
  it('counts the white keys of one octave', () => {
    expect(whiteKeyCount(60, 71)).toBe(7)
  })
  it('includes both ends of the range', () => {
    expect(whiteKeyCount(60, 60)).toBe(1)
    expect(whiteKeyCount(60, 72)).toBe(8)
  })
  it('is zero for a lone black key or an inverted range', () => {
    expect(whiteKeyCount(61, 61)).toBe(0)
    expect(whiteKeyCount(62, 61)).toBe(0)
  })
  it('counts 36 white keys on the default keyboard', () => {
    expect(whiteKeyCount(KEYBOARD_LOW, KEYBOARD_HIGH)).toBe(36)
  })
})

// Range 60..72 over an 800px canvas: 8 white keys, so a white key is 100px wide.
describe('keyRect', () => {
  it('places the first white key at the left edge', () => {
    expect(keyRect(60, 800, 60, 72)).toEqual({ x: 0, width: 100, isBlack: false })
  })
  it('lays white keys edge to edge', () => {
    expect(keyRect(62, 800, 60, 72)).toEqual({ x: 100, width: 100, isBlack: false })
    expect(keyRect(72, 800, 60, 72)).toEqual({ x: 700, width: 100, isBlack: false })
  })
  it('centres a black key on the border after the white key below it, at 60% width', () => {
    expect(keyRect(61, 800, 60, 72)).toEqual({ x: 70, width: 60, isBlack: true })
    expect(keyRect(63, 800, 60, 72)).toEqual({ x: 170, width: 60, isBlack: true })
    expect(keyRect(70, 800, 60, 72)).toEqual({ x: 570, width: 60, isBlack: true })
  })
  it('scales with the canvas width', () => {
    expect(keyRect(62, 400, 60, 72)).toEqual({ x: 50, width: 50, isBlack: false })
  })
  it('is null just outside the range', () => {
    expect(keyRect(59, 800, 60, 72)).toBeNull()
    expect(keyRect(73, 800, 60, 72)).toBeNull()
  })
  it('keeps both ends of the range', () => {
    expect(keyRect(60, 800, 60, 72)).not.toBeNull()
    expect(keyRect(72, 800, 60, 72)).not.toBeNull()
  })
  it('is null for a black key at the bottom of the range, which has no white key below it', () => {
    expect(keyRect(61, 800, 61, 72)).toBeNull()
  })
  it('keeps a black key right above the bottom of the range', () => {
    // 62..64: white keys 62, 64; the black key 63 sits after the first of them.
    expect(keyRect(63, 200, 62, 64)).toEqual({ x: 70, width: 60, isBlack: true })
  })
  it('keeps a black key at the top of the range', () => {
    // 60..70: 6 white keys over 600px.
    expect(keyRect(70, 600, 60, 70)).toEqual({ x: 570, width: 60, isBlack: true })
  })
  it('defaults to the full keyboard', () => {
    expect(keyRect(36, 3600)).toEqual({ x: 0, width: 100, isBlack: false })
    expect(keyRect(37, 3600)).toEqual({ x: 70, width: 60, isBlack: true })
    expect(keyRect(96, 3600)).toEqual({ x: 3500, width: 100, isBlack: false })
    expect(keyRect(35, 3600)).toBeNull()
    expect(keyRect(97, 3600)).toBeNull()
  })
})

describe('keyBounds', () => {
  it('gives a white key the full height', () => {
    expect(keyBounds(62, 800, 100, 60, 72)).toEqual({
      midi: 62,
      x: 100,
      width: 100,
      isBlack: false,
      height: 100,
    })
  })
  it('gives a black key 60% of the height', () => {
    expect(keyBounds(61, 800, 100, 60, 72)).toEqual({
      midi: 61,
      x: 70,
      width: 60,
      isBlack: true,
      height: 60,
    })
  })
  it('is null for a note without a key', () => {
    expect(keyBounds(73, 800, 100, 60, 72)).toBeNull()
  })
  it('defaults to the full keyboard', () => {
    expect(keyBounds(36, 3600, 200)).toEqual({
      midi: 36,
      x: 0,
      width: 100,
      isBlack: false,
      height: 200,
    })
  })
})

describe('drawnKeys', () => {
  it('lists the white keys first, then the black keys, each low to high', () => {
    expect(drawnKeys(800, 100, 60, 72).map((k) => k.midi)).toEqual([
      60, 62, 64, 65, 67, 69, 71, 72, 61, 63, 66, 68, 70,
    ])
  })
  it('drops a black key at the bottom of the range', () => {
    expect(drawnKeys(400, 100, 61, 64).map((k) => k.midi)).toEqual([62, 64, 63])
  })
  it('carries each key rectangle', () => {
    expect(drawnKeys(800, 100, 71, 72)).toEqual([
      { midi: 71, x: 0, width: 400, isBlack: false, height: 100 },
      { midi: 72, x: 400, width: 400, isBlack: false, height: 100 },
    ])
  })
  it('draws the 61 keys of the default keyboard', () => {
    expect(drawnKeys(3600, 100)).toHaveLength(61)
  })
  it('is empty for an inverted range', () => {
    expect(drawnKeys(800, 100, 72, 60)).toEqual([])
  })
})

// Range 60..72 over 800x100: C#4 is drawn at x 70..130, y 0..60.
describe('noteForKeyPoint', () => {
  const at = (x: number, y: number) => noteForKeyPoint(x, y, 800, 100, 60, 72)

  it('hits a white key', () => {
    expect(at(50, 90)).toBe(60)
    expect(at(250, 50)).toBe(64)
  })
  it('hits a black key inside its drawn region', () => {
    expect(at(100, 10)).toBe(61)
  })
  it('prefers the black key where it overlaps a white key', () => {
    expect(at(80, 30)).toBe(61)
    expect(at(120, 30)).toBe(61)
  })
  it('hits the white key below a black key, in the bottom band', () => {
    expect(at(80, 70)).toBe(60)
    expect(at(120, 70)).toBe(62)
  })
  it('includes the left edge of a key and excludes its right edge', () => {
    expect(at(70, 10)).toBe(61)
    expect(at(69.9, 10)).toBe(60)
    expect(at(130, 10)).toBe(62)
    expect(at(129.9, 10)).toBe(61)
  })
  it('hands the border between two white keys to the right one', () => {
    expect(at(99.9, 90)).toBe(60)
    expect(at(100, 90)).toBe(62)
  })
  it('includes the top of a key and excludes its bottom', () => {
    expect(at(100, 0)).toBe(61)
    expect(at(100, 59.9)).toBe(61)
    expect(at(100, 60)).toBe(62)
    expect(at(50, 99.9)).toBe(60)
    expect(at(50, 100)).toBeNull()
    expect(at(50, -0.1)).toBeNull()
  })
  it('is null left and right of the keyboard', () => {
    expect(at(-0.1, 50)).toBeNull()
    expect(at(799.9, 50)).toBe(72)
    expect(at(800, 50)).toBeNull()
  })
  it('defaults to the full keyboard', () => {
    // Default range 36..96 over 3600px: a white key is 100px wide, C#2 is at x 70..130.
    expect(noteForKeyPoint(100, 10, 3600, 100)).toBe(37)
    expect(noteForKeyPoint(100, 90, 3600, 100)).toBe(38)
  })
  it('maps the centre of every default key back to that key', () => {
    const W = 1080
    const H = 200
    for (let midi = KEYBOARD_LOW; midi <= KEYBOARD_HIGH; midi++) {
      const rect = keyRect(midi, W)
      if (!rect) throw new Error(`no rect for ${midi}`)
      const y = rect.isBlack ? H * 0.3 : H * 0.9
      expect(noteForKeyPoint(rect.x + rect.width / 2, y, W, H)).toBe(midi)
    }
  })
})
