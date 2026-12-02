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
  it('puts a future note above the hit line', () => {
    expect(noteY({ startMs: 1500 }, 1000, cfg)).toBeCloseTo(500)
  })
})

describe('barHeight', () => {
  it('never goes below 2 px', () => {
    expect(barHeight(5, 0.2)).toBe(2)
  })
})

describe('barRect', () => {
  it('centres a bar over a black key', () => {
    expect(barRect(61, 800, 60, 72)).toEqual({ x: 79, width: 42 })
  })
  it('is empty for a note without a key', () => {
    expect(barRect(59, 800, 60, 72)).toEqual({ x: 0, width: 0 })
  })
})

describe('isBarVisible', () => {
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
  it('is half the width of a narrow bar', () => {
    expect(barCornerRadius(8, 100)).toBe(4)
  })
  it('is half the height of a short bar', () => {
    expect(barCornerRadius(100, 6)).toBe(3)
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
  it('sizes the number at 80% of a short bar', () => {
    expect(fingerPlacement(bar({ height: 20, topY: 480 }), 600)).toEqual({ centreY: 488, size: 16 })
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
  it('drops the number when its centre is exactly half a size from the top', () => {
    expect(fingerPlacement(bar({ topY: -100, bottomY: 35 }), 600)).toBeNull()
    expect(fingerPlacement(bar({ topY: -100, bottomY: 36 }), 600)).toEqual({
      centreY: 15,
      size: 28,
    })
  })
})
