import { describe, it, expect } from 'vitest'
import { Matcher, MatchOutcome } from '../../src/engine/matcher'
import { Hand, type Chart } from '../../src/engine/chart'
import { InputEventType } from '../../src/core/events'
const chart: Chart = {
  bpm: 60,
  targets: [
    { id: 't1', midi: 60, startMs: 0, durMs: 500, hand: Hand.Right },
    { id: 't2', midi: 62, startMs: 500, durMs: 500, hand: Hand.Right },
  ],
}
describe('matcher', () => {
  it('counts an on-event within the window as a hit', () => {
    const m = new Matcher(chart, { windowMs: 150 })
    expect(m.handle({ note: 60, type: InputEventType.On, time: 40 }).result).toBe(MatchOutcome.Hit)
  })
  it('counts a wrong note as a miss', () => {
    const m = new Matcher(chart, { windowMs: 150 })
    expect(m.handle({ note: 65, type: InputEventType.On, time: 40 }).result).toBe(
      MatchOutcome.Wrong,
    )
  })
  it('marks a target missed when its window passes with no input', () => {
    const m = new Matcher(chart, { windowMs: 150 })
    m.advanceTo(800) // both t1's window closed
    expect(m.missed().map((t) => t.id)).toContain('t1')
  })
})

describe('matcher details', () => {
  const on = (note: number, time: number) => ({ note, type: InputEventType.On, time })
  const twin: Chart = {
    bpm: 60,
    targets: [
      { id: 'x', midi: 60, startMs: 0, durMs: 100, hand: Hand.Right },
      { id: 'y', midi: 60, startMs: 200, durMs: 100, hand: Hand.Right },
    ],
  }

  it('ignores a note-off without touching the targets', () => {
    const m = new Matcher(chart, { windowMs: 150 })
    expect(m.handle({ note: 60, type: InputEventType.Off, time: 40 })).toEqual({
      result: MatchOutcome.Ignored,
    })
    expect(m.pending()).toHaveLength(2)
  })

  it('reports the signed timing deviation and the matched target', () => {
    const m = new Matcher(chart, { windowMs: 150 })
    expect(m.handle(on(60, -30))).toEqual({
      result: MatchOutcome.Hit,
      target: chart.targets[0],
      timingDevMs: -30,
    })
  })

  it('does not match a target that was already hit', () => {
    const m = new Matcher(chart, { windowMs: 150 })
    m.handle(on(60, 0))
    expect(m.handle(on(60, 0)).result).toBe(MatchOutcome.Wrong)
  })

  it('accepts an event exactly at either edge of the window', () => {
    expect(new Matcher(chart, { windowMs: 150 }).handle(on(60, -150)).result).toBe(MatchOutcome.Hit)
    expect(new Matcher(chart, { windowMs: 150 }).handle(on(60, 150)).result).toBe(MatchOutcome.Hit)
  })

  it('rejects an event just before the window', () => {
    expect(new Matcher(chart, { windowMs: 150 }).handle(on(60, -151)).result).toBe(
      MatchOutcome.Wrong,
    )
  })

  it('rejects an event just after the window', () => {
    expect(new Matcher(chart, { windowMs: 150 }).handle(on(60, 151)).result).toBe(
      MatchOutcome.Wrong,
    )
  })

  it('matches the target closest in time among equal notes', () => {
    const m = new Matcher(twin, { windowMs: 150 })
    expect(m.handle(on(60, 150)).target?.id).toBe('y')
  })

  it('matches the earlier target when two are equally close', () => {
    const m = new Matcher(twin, { windowMs: 150 })
    expect(m.handle(on(60, 100)).target?.id).toBe('x')
  })

  it('keeps a target pending until its window has fully passed', () => {
    const m = new Matcher(chart, { windowMs: 150 })
    m.advanceTo(0)
    m.advanceTo(150)
    expect(m.missed()).toEqual([])
    m.advanceTo(151)
    expect(m.missed().map((t) => t.id)).toEqual(['t1'])
    expect(m.pending().map((t) => t.id)).toEqual(['t2'])
  })
})
