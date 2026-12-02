import { describe, it, expect } from 'vitest'
import { staffLayout } from '../../src/render/staff-layout'

describe('staffLayout', () => {
  // 1000x500: gap 35, middle line at y 250, bottom line at y 320.
  it('spaces the five lines one gap apart around the middle, bottom to top', () => {
    const layout = staffLayout(1000, 500, 64)
    expect(layout.gap).toBeCloseTo(35)
    expect(layout.midY).toBe(250)
    expect(layout.lineYs).toHaveLength(5)
    ;[320, 285, 250, 215, 180].forEach((y, i) => expect(layout.lineYs[i]).toBeCloseTo(y))
  })
  it('spans the lines from 18% to 82% of the width and centres the note between', () => {
    const layout = staffLayout(1000, 500, 64)
    expect(layout.x0).toBeCloseTo(180)
    expect(layout.x1).toBeCloseTo(820)
    expect(layout.noteX).toBeCloseTo(500)
  })
  it('caps the gap at 46 px on a tall canvas', () => {
    expect(staffLayout(1000, 1000, 64).gap).toBe(46)
  })
  it('thickens the lines with the gap, from at least 2 px', () => {
    expect(staffLayout(1000, 1000, 64).lineWidth).toBeCloseTo(2.76)
    expect(staffLayout(1000, 100, 64).lineWidth).toBe(2)
  })
  it('puts E4 on the bottom line, with no ledger line', () => {
    const layout = staffLayout(1000, 500, 64)
    expect(layout.noteY).toBeCloseTo(320)
    expect(layout.ledgerYs).toEqual([])
  })
  it('puts F5 on the top line', () => {
    expect(staffLayout(1000, 500, 77).noteY).toBeCloseTo(180)
  })
  it('puts the note head half a gap below the line for each step down', () => {
    expect(staffLayout(1000, 500, 62).noteY).toBeCloseTo(337.5)
  })
  it('puts middle C on one ledger line below the staff', () => {
    const layout = staffLayout(1000, 500, 60)
    expect(layout.noteY).toBeCloseTo(355)
    expect(layout.ledgerYs).toHaveLength(1)
    expect(layout.ledgerYs[0]).toBeCloseTo(355)
  })
  it('puts a note between two ledger lines on the nearer one only', () => {
    const layout = staffLayout(1000, 500, 59)
    expect(layout.ledgerYs).toHaveLength(1)
    expect(layout.ledgerYs[0]).toBeCloseTo(355)
  })
  it('adds a ledger line for every second step below the staff', () => {
    const layout = staffLayout(1000, 500, 53)
    expect(layout.ledgerYs).toHaveLength(3)
    ;[355, 390, 425].forEach((y, i) => expect(layout.ledgerYs[i]).toBeCloseTo(y))
  })
})
