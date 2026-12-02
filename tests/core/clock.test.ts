import { describe, it, expect } from 'vitest'
import { ManualClock, PausableClock, offsetClock } from '../../src/core/clock'

function started(baseAt = 100) {
  const base = new ManualClock()
  base.t = baseAt
  const clock = new PausableClock(base)
  clock.resume()
  return { base, clock }
}

describe('offsetClock', () => {
  it('reports base time minus the origin (negative during lead-in)', () => {
    const base = new ManualClock()
    const lead = 3000
    const origin = base.now() + lead
    const song = offsetClock(base, origin)
    expect(song.now()).toBe(-3000)
    base.advance(3000)
    expect(song.now()).toBe(0)
    base.advance(500)
    expect(song.now()).toBe(500)
  })
})

describe('PausableClock', () => {
  it('starts paused at zero and ignores base time', () => {
    const base = new ManualClock()
    const clock = new PausableClock(base)
    base.advance(50)
    expect(clock.isRunning).toBe(false)
    expect(clock.now()).toBe(0)
  })

  it('advances with the base clock once resumed', () => {
    const { base, clock } = started()
    base.advance(10)
    expect(clock.isRunning).toBe(true)
    expect(clock.now()).toBe(10)
  })

  it('keeps its elapsed time when resumed twice', () => {
    const { base, clock } = started()
    base.advance(10)
    clock.resume()
    base.advance(5)
    expect(clock.now()).toBe(15)
  })

  it('freezes at the elapsed time on pause', () => {
    const { base, clock } = started()
    base.advance(10)
    clock.pause()
    base.advance(5)
    expect(clock.isRunning).toBe(false)
    expect(clock.now()).toBe(10)
  })

  it('does not accumulate time when paused twice', () => {
    const { base, clock } = started()
    base.advance(10)
    clock.pause()
    base.advance(5)
    clock.pause()
    expect(clock.now()).toBe(10)
  })

  it('does not accumulate base time when pausing a clock that never ran', () => {
    const base = new ManualClock()
    base.t = 100
    const clock = new PausableClock(base)
    clock.pause()
    expect(clock.now()).toBe(0)
  })

  it('continues from a snapped time', () => {
    const { base, clock } = started()
    base.advance(10)
    clock.setTo(1000)
    base.advance(5)
    expect(clock.now()).toBe(1005)
  })

  it('resumes from where it paused', () => {
    const { base, clock } = started()
    base.advance(10)
    clock.pause()
    base.advance(100)
    clock.resume()
    base.advance(3)
    expect(clock.now()).toBe(13)
  })
})
