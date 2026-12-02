import { describe, it, expect } from 'vitest'
import { keyFeedback } from '../../src/render/key-feedback'

describe('keyFeedback', () => {
  it('is correct when a pressed key was expected', () => {
    expect(keyFeedback(true, true, true)).toBe('correct')
  })
  it('is wrong when a key is pressed while other notes were expected', () => {
    expect(keyFeedback(true, false, true)).toBe('wrong')
  })
  it('is free when a key is pressed and nothing was expected', () => {
    expect(keyFeedback(true, false, false)).toBe('free')
  })
  it('is a guide when an expected key is not pressed', () => {
    expect(keyFeedback(false, true, true)).toBe('guide')
  })
  it('is idle when a key is neither pressed nor expected', () => {
    expect(keyFeedback(false, false, false)).toBe('idle')
  })
  it('stays idle for an unpressed key while other notes are expected', () => {
    expect(keyFeedback(false, false, true)).toBe('idle')
  })
})
