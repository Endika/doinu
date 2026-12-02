import { describe, it, expect } from 'vitest'
import { colorForPitchClass, PITCH_COLORS } from '../../src/render/colors'

describe('colorForPitchClass', () => {
  it.each([
    [0, '#e6194b'],
    [1, '#f58231'],
    [11, '#469990'],
    [12, '#e6194b'],
    [13, '#f58231'],
    [60, '#e6194b'],
    [-1, '#469990'],
    [-12, '#e6194b'],
  ])('maps pitch class %i to %s', (pc, color) => {
    expect(colorForPitchClass(pc)).toBe(color)
  })

  it('has one distinct color per pitch class', () => {
    expect(new Set(PITCH_COLORS).size).toBe(12)
  })
})
