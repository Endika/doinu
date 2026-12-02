import { describe, it, expect } from 'vitest'
import { leadInMs, expectedNotesAt } from '../../src/render/timeline'

describe('leadInMs', () => {
  it('is the full-height fall time (hitLineY / pxPerMs)', () => {
    expect(leadInMs(600, 0.15)).toBeCloseTo(4000)
  })
  it('is zero when the speed is zero', () => {
    expect(leadInMs(600, 0)).toBe(0)
  })
  it('is zero when the speed is negative', () => {
    expect(leadInMs(600, -0.15)).toBe(0)
  })
})

describe('expectedNotesAt', () => {
  const targets = [
    { midi: 60, startMs: 0 },
    { midi: 62, startMs: 1000 },
    { midi: 64, startMs: 2000 },
  ]
  it('returns the notes whose window is open at nowMs', () => {
    expect([...expectedNotesAt(targets, 1000, 150)]).toEqual([62])
  })
  it('returns several notes when their windows overlap', () => {
    expect([...expectedNotesAt(targets, 500, 600)]).toEqual([60, 62])
  })
  it('returns nothing during the lead-in', () => {
    expect(expectedNotesAt(targets, -2000, 150).size).toBe(0)
  })
  it('includes a note exactly a window after its start', () => {
    expect(expectedNotesAt(targets, 150, 150).has(60)).toBe(true)
    expect(expectedNotesAt(targets, 151, 150).has(60)).toBe(false)
  })
  it('includes a note exactly a window before its start', () => {
    expect(expectedNotesAt(targets, 850, 150).has(62)).toBe(true)
    expect(expectedNotesAt(targets, 849, 150).has(62)).toBe(false)
  })
  it('returns nothing without targets', () => {
    expect(expectedNotesAt([], 0, 150).size).toBe(0)
  })
})
