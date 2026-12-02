import { describe, it, expect } from 'vitest'
import { leadInMs, expectedNotesAt } from '../../src/render/timeline'

describe('leadInMs', () => {
  it('is the full-height fall time (hitLineY / pxPerMs)', () => {
    expect(leadInMs(600, 0.15)).toBeCloseTo(4000)
  })
  it('is zero when the speed is zero', () => {
    expect(leadInMs(600, 0)).toBe(0)
  })
})

describe('expectedNotesAt', () => {
  const targets = [
    { midi: 60, startMs: 0 },
    { midi: 62, startMs: 1000 },
    { midi: 64, startMs: 2000 },
  ]
  it('includes a note exactly a window before its start', () => {
    expect(expectedNotesAt(targets, 850, 150).has(62)).toBe(true)
    expect(expectedNotesAt(targets, 849, 150).has(62)).toBe(false)
  })
})
