import { describe, expect, it } from 'vitest'
import { ScoreResult, Scorer } from '../../src/engine/scoring'

describe('scoring', () => {
  it('computes accuracy and mean timing deviation from results', () => {
    const s = new Scorer()
    s.record({ result: ScoreResult.Hit, timingDevMs: 20 })
    s.record({ result: ScoreResult.Hit, timingDevMs: 60 })
    s.record({ result: ScoreResult.Wrong })
    s.record({ result: ScoreResult.Missed })
    const m = s.summary()
    expect(m.accuracy).toBeCloseTo(0.5) // 2 hits / 4 targets (hits + wrong + missed)
    expect(m.meanTimingDevMs).toBeCloseTo(40) // mean of |20|,|60|
  })
})

describe('scoring edge cases', () => {
  it('reports zeros for an empty run', () => {
    expect(new Scorer().summary()).toEqual({
      accuracy: 0,
      meanTimingDevMs: 0,
      meanFindMs: 0,
      tempoBpm: 0,
    })
  })

  it('averages timing only over hits that carry a deviation', () => {
    const s = new Scorer()
    s.record({ result: ScoreResult.Hit, timingDevMs: -20 })
    s.record({ result: ScoreResult.Hit })
    s.record({ result: ScoreResult.Wrong, timingDevMs: 500 })
    expect(s.summary().meanTimingDevMs).toBe(20)
  })

  it('averages find time only over hits that carry one', () => {
    const s = new Scorer()
    s.record({ result: ScoreResult.Hit, findMs: 100 })
    s.record({ result: ScoreResult.Hit })
    s.record({ result: ScoreResult.Wrong, findMs: 900 })
    expect(s.summary().meanFindMs).toBe(100)
  })
})
