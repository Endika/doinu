import { describe, it, expect, vi } from 'vitest'
import { Engine } from '../../src/engine/engine'
import { FakeInputAdapter } from '../../src/core/fake-adapter'
import { ManualClock } from '../../src/core/clock'
import { Hand } from '../../src/engine/chart'
import { InputEventType } from '../../src/core/events'
const chart = {
  bpm: 60,
  targets: [
    { id: 'a', midi: 60, startMs: 0, durMs: 400, hand: Hand.Right },
    { id: 'b', midi: 62, startMs: 400, durMs: 400, hand: Hand.Right },
  ],
}
describe('engine', () => {
  it('plays a chart and reports a correct summary', () => {
    const clock = new ManualClock()
    const adapter = new FakeInputAdapter([
      { note: 60, type: InputEventType.On, time: 30 },
      { note: 62, type: InputEventType.On, time: 430 },
    ])
    const engine = new Engine(chart, adapter, clock, { windowMs: 150 })
    engine.start()
    adapter.play()
    clock.t = 1000
    engine.tick()
    const m = engine.summary()
    expect(m.accuracy).toBeCloseTo(1)
  })
})

describe('engine details', () => {
  function setup(windowMs = 150) {
    const clock = new ManualClock()
    const adapter = new FakeInputAdapter([])
    const engine = new Engine(chart, adapter, clock, { windowMs })
    return { clock, adapter, engine }
  }
  const on = (note: number, time: number) => ({ note, type: InputEventType.On, time })
  const off = (note: number, time: number) => ({ note, type: InputEventType.Off, time })

  it('stops its input adapter', () => {
    const { adapter, engine } = setup()
    const stop = vi.spyOn(adapter, 'stop')
    engine.stop()
    expect(stop).toHaveBeenCalledOnce()
  })

  it('passes its window to the matcher', () => {
    const { engine } = setup(50)
    engine.onInput(on(60, 100))
    expect(engine.summary().accuracy).toBe(0)
    expect(engine.pendingTargets().map((t) => t.id)).toEqual(['a', 'b'])
  })

  it('records a wrong note as a failed attempt', () => {
    const { engine } = setup()
    engine.onInput(on(60, 30))
    engine.onInput(on(99, 40))
    expect(engine.summary().accuracy).toBe(0.5)
  })

  it('does not score a note-off', () => {
    const { engine } = setup()
    engine.onInput(on(60, 30))
    engine.onInput(off(60, 200))
    expect(engine.summary().accuracy).toBe(1)
  })

  it('reports the timing deviation and find time of a hit', () => {
    const { engine } = setup()
    engine.onInput(on(62, 430))
    const s = engine.summary()
    expect(s.meanTimingDevMs).toBe(30)
    expect(s.meanFindMs).toBe(180)
  })

  it('passes the chart tempo to the summary', () => {
    expect(setup().engine.summary().tempoBpm).toBe(60)
  })

  it('records a missed target once however often it ticks', () => {
    const { clock, engine } = setup()
    engine.onInput(on(60, 30))
    clock.t = 1000
    engine.tick()
    engine.tick()
    expect(engine.summary().accuracy).toBe(0.5)
  })

  it('does not miss a target before its window closes', () => {
    const { clock, engine } = setup()
    clock.t = 150
    engine.tick()
    engine.onInput(on(60, 150))
    expect(engine.summary().accuracy).toBe(1)
  })

  it('tracks the held notes in the frame state', () => {
    const { clock, engine } = setup()
    clock.t = 77
    engine.onInput(on(60, 1))
    engine.onInput(on(64, 2))
    engine.onInput(off(60, 3))
    expect(engine.frameState()).toEqual({
      nowMs: 77,
      targets: chart.targets,
      activeNotes: new Set([64]),
    })
  })

  it('hands out a copy of the held notes', () => {
    const { engine } = setup()
    engine.frameState().activeNotes.add(1)
    expect(engine.frameState().activeNotes.size).toBe(0)
  })

  it('lists the targets that are still pending', () => {
    const { engine } = setup()
    engine.onInput(on(60, 30))
    expect(engine.pendingTargets().map((t) => t.id)).toEqual(['b'])
  })
})
