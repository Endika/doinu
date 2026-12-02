import { describe, it, expect } from 'vitest'
import {
  barCornerRadius,
  barHeight,
  barRect,
  fingerPlacement,
  isBarVisible,
  noteY,
} from '../../src/render/falling-notes'

const cfg = { hitLineY: 600, pxPerMs: 0.2 }

describe('noteY', () => {
  it('puts a note on the hit line exactly at its start time', () => {
    expect(noteY({ startMs: 1000 }, 1000, cfg)).toBeCloseTo(600)
  })
  it('puts a future note above the hit line', () => {
    expect(noteY({ startMs: 1500 }, 1000, cfg)).toBeCloseTo(500)
  })
  it('puts a past note below the hit line', () => {
    expect(noteY({ startMs: 800 }, 1000, cfg)).toBeCloseTo(640)
  })
})

describe('barHeight', () => {
  it('scales the duration by the speed', () => {
    expect(barHeight(1000, 0.2)).toBeCloseTo(200)
  })
  it('never goes below 2 px', () => {
    expect(barHeight(5, 0.2)).toBe(2)
  })
})

describe('barRect', () => {
  it('centres a bar at 70% of its white key', () => {
    // Range 60..72 over 800px: D4 is the key at x 100..200.
    expect(barRect(62, 800, 60, 72)).toEqual({ x: 115, width: 70 })
  })
  it('centres a bar over a black key', () => {
    expect(barRect(61, 800, 60, 72)).toEqual({ x: 79, width: 42 })
  })
  it('keeps a bar at least 2 px wide, centred on its key', () => {
    const { x, width } = barRect(62, 2, 60, 72)
    expect(width).toBe(2)
    expect(x).toBeCloseTo(0.25 + (0.25 - 2) / 2)
  })
  it('is empty for a note without a key', () => {
    expect(barRect(59, 800, 60, 72)).toEqual({ x: 0, width: 0 })
  })
  it('defaults to the full keyboard', () => {
    expect(barRect(36, 3600)).toEqual({ x: 15, width: 70 })
  })
})

describe('isBarVisible', () => {
  it('is true for a bar inside the canvas', () => {
    expect(isBarVisible(100, 200, 600)).toBe(true)
  })
  it('is true while the bottom edge is on the top of the canvas', () => {
    expect(isBarVisible(-50, 0, 600)).toBe(true)
  })
  it('is false once the bar is entirely above the canvas', () => {
    expect(isBarVisible(-50, -1, 600)).toBe(false)
  })
  it('is true while the top edge is on the bottom of the canvas', () => {
    expect(isBarVisible(600, 700, 600)).toBe(true)
  })
  it('is false once the bar is entirely below the canvas', () => {
    expect(isBarVisible(601, 700, 600)).toBe(false)
  })
})

describe('barCornerRadius', () => {
  it('is 6 px for a big bar', () => {
    expect(barCornerRadius(100, 100)).toBe(6)
    expect(barCornerRadius(12, 12)).toBe(6)
  })
  it('is half the width of a narrow bar', () => {
    expect(barCornerRadius(8, 100)).toBe(4)
  })
  it('is half the height of a short bar', () => {
    expect(barCornerRadius(100, 6)).toBe(3)
  })
  it('is never negative', () => {
    expect(barCornerRadius(100, -10)).toBe(0)
    expect(barCornerRadius(-10, 100)).toBe(0)
  })
})

describe('fingerPlacement', () => {
  const bar = (over: Partial<Parameters<typeof fingerPlacement>[0]>) => ({
    width: 50,
    height: 100,
    topY: 400,
    bottomY: 500,
    ...over,
  })

  it('rides just above the leading edge, at the largest size of 28 px', () => {
    expect(fingerPlacement(bar({}), 600)).toEqual({ centreY: 479, size: 28 })
  })
  it('sizes the number at 80% of a short bar', () => {
    expect(fingerPlacement(bar({ height: 20, topY: 480 }), 600)).toEqual({ centreY: 488, size: 16 })
  })
  it('sizes the number at 95% of a narrow bar', () => {
    expect(fingerPlacement(bar({ width: 20 }), 600)?.size).toBeCloseTo(19)
  })
  it('never sizes the number below 12 px for a very short bar', () => {
    expect(fingerPlacement(bar({ height: 0, topY: 480 }), 600)?.size).toBe(12)
  })
  it('keeps the number on the canvas when the leading edge is below it', () => {
    expect(fingerPlacement(bar({ topY: 500, bottomY: 700 }), 600)).toEqual({
      centreY: 579,
      size: 28,
    })
  })
  it('draws a number of exactly 10 px', () => {
    expect(fingerPlacement(bar({ width: 10 / 0.95 }), 600)?.size).toBe(10)
  })
  it('draws nothing when the bar is too narrow for a legible number', () => {
    expect(fingerPlacement(bar({ width: 10 }), 600)).toBeNull()
  })
  it('drops the number once the bar has almost left through the hit line', () => {
    expect(fingerPlacement(bar({ height: 20, topY: 481 }), 600)).toBeNull()
  })
  it('drops the number when it would sit above the canvas', () => {
    expect(fingerPlacement(bar({ topY: -100, bottomY: 0 }), 600)).toBeNull()
  })
  it('drops the number when its centre is exactly half a size from the top', () => {
    expect(fingerPlacement(bar({ topY: -100, bottomY: 35 }), 600)).toBeNull()
    expect(fingerPlacement(bar({ topY: -100, bottomY: 36 }), 600)).toEqual({
      centreY: 15,
      size: 28,
    })
  })
})
