import { describe, it, expect } from 'vitest'
import { MelodyMode } from '../../src/modes/melody-mode'
import { CURRICULUM } from '../../src/content/curriculum'
import { Hand } from '../../src/engine/chart'
describe('melody mode', () => {
  it('builds a playable chart from a curriculum exercise', () => {
    const ex = CURRICULUM.find((e) => e.id === 'twinkle-1')!
    const chart = new MelodyMode(ex).buildChart()
    expect(chart.targets.length).toBeGreaterThan(0)
    expect(chart.targets.every((t) => t.hand === Hand.Right)).toBe(true)
  })
  it('passes when accuracy >= threshold', () => {
    const ex = CURRICULUM.find((e) => e.id === 'twinkle-1')!
    const verdict = new MelodyMode(ex).evaluate({
      accuracy: 0.95,
      meanFindMs: 800,
      meanTimingDevMs: 30,
      tempoBpm: 60,
    })
    expect(verdict.passed).toBe(true)
  })
  it('fails when accuracy is below threshold', () => {
    const ex = CURRICULUM.find((e) => e.id === 'twinkle-1')!
    const verdict = new MelodyMode(ex).evaluate({
      accuracy: 0.5,
      meanFindMs: 800,
      meanTimingDevMs: 30,
      tempoBpm: 60,
    })
    expect(verdict.passed).toBe(false)
  })
})

describe('melody mode details', () => {
  const exercise = { id: 'm', title: 'M', bpm: 120, notes: [60, 62, 64], passAccuracy: 0.9 }

  it('lays the notes one beat apart with sequential ids', () => {
    const chart = new MelodyMode(exercise).buildChart()
    expect(chart.bpm).toBe(120)
    expect(chart.targets.map((t) => [t.id, t.midi, t.startMs, t.durMs])).toEqual([
      ['n0', 60, 0, 500],
      ['n1', 62, 500, 500],
      ['n2', 64, 1000, 500],
    ])
  })

  it('passes at exactly the accuracy threshold', () => {
    expect(
      new MelodyMode(exercise).evaluate({
        accuracy: 0.9,
        meanFindMs: 0,
        meanTimingDevMs: 0,
        tempoBpm: 120,
      }),
    ).toEqual({ passed: true, accuracy: 0.9 })
  })
})
