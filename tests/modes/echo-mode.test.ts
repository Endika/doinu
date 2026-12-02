import { describe, it, expect } from 'vitest'
import { SequenceMatcher, ECHO_PHRASES, PressResult } from '../../src/modes/echo-mode'

describe('SequenceMatcher', () => {
  it('matches a perfect echo with accuracy 1', () => {
    const m = new SequenceMatcher([60, 62, 64])
    expect(m.press(60)).toBe(PressResult.Correct)
    expect(m.press(62)).toBe(PressResult.Correct)
    expect(m.press(64)).toBe(PressResult.Correct)
    expect(m.done).toBe(true)
    expect(m.accuracy()).toBe(1)
  })
  it('counts wrong presses without advancing and lowers accuracy', () => {
    const m = new SequenceMatcher([60, 62])
    expect(m.press(61)).toBe(PressResult.Wrong) // wrong, no advance
    expect(m.index).toBe(0)
    expect(m.press(60)).toBe(PressResult.Correct)
    expect(m.press(62)).toBe(PressResult.Correct)
    expect(m.done).toBe(true)
    expect(m.wrongs).toBe(1)
    expect(m.accuracy()).toBeCloseTo(2 / 3)
  })
  it('ships a few phrases', () => {
    expect(ECHO_PHRASES.length).toBeGreaterThanOrEqual(3)
    expect(ECHO_PHRASES.every((p) => p.notes.length > 0 && p.noteDurMs > 0)).toBe(true)
  })
})

describe('SequenceMatcher details', () => {
  it('is not affected by later changes to the array it was built from', () => {
    const notes = [60, 62]
    const m = new SequenceMatcher(notes)
    notes[0] = 99
    expect(m.press(60)).toBe(PressResult.Correct)
  })

  it('has accuracy 1 when there is nothing to echo, even after a stray press', () => {
    const m = new SequenceMatcher([])
    expect(m.accuracy()).toBe(1)
    m.press(60)
    expect(m.accuracy()).toBe(1)
  })
})
