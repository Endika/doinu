import { describe, expect, it } from 'vitest'
import { InputSource } from '../../src/core/input-adapter'
import { MasteryState } from '../../src/progress/mastery'
import { nextInputPref, pickCurrentExerciseId, selectAdapter, waitEnabled } from '../../src/ui/app'

describe('adapter selection', () => {
  it('uses midi when web midi is available', () => {
    expect(selectAdapter({ hasWebMidi: true }).capabilities.source).toBe(InputSource.Midi)
  })
  it('falls back to the microphone (monophonic) when no midi', () => {
    const a = selectAdapter({ hasWebMidi: false })
    expect(a.capabilities.source).toBe(InputSource.Mic)
    expect(a.capabilities.polyphonic).toBe(false)
  })
  it('honours a stored preference: mic even with midi, midi when available', () => {
    expect(selectAdapter({ hasWebMidi: true }, 'mic').capabilities.source).toBe(InputSource.Mic)
    expect(selectAdapter({ hasWebMidi: true }, 'midi').capabilities.source).toBe(InputSource.Midi)
    expect(selectAdapter({ hasWebMidi: false }, 'midi').capabilities.source).toBe(InputSource.Mic)
  })
  it('honours the on-screen keyboard preference, with or without Web MIDI', () => {
    const withMidi = selectAdapter({ hasWebMidi: true }, 'virtual')
    const withoutMidi = selectAdapter({ hasWebMidi: false }, 'virtual')
    expect(withMidi.capabilities.source).toBe(InputSource.Virtual)
    expect(withoutMidi.capabilities.source).toBe(InputSource.Virtual)
    expect(withMidi.capabilities.polyphonic).toBe(true)
  })
})

describe('nextInputPref', () => {
  it('cycles midi → mic → virtual → midi when Web MIDI exists', () => {
    const env = { hasWebMidi: true }
    expect(nextInputPref(env, 'midi')).toBe('mic')
    expect(nextInputPref(env, 'mic')).toBe('virtual')
    expect(nextInputPref(env, 'virtual')).toBe('midi')
  })
  it('switches mic ↔ virtual without Web MIDI', () => {
    const env = { hasWebMidi: false }
    expect(nextInputPref(env, 'mic')).toBe('virtual')
    expect(nextInputPref(env, 'virtual')).toBe('mic')
  })
})

describe('waitEnabled', () => {
  it('defaults to waiting (on) and only "off" disables it', () => {
    expect(waitEnabled(null)).toBe(true)
    expect(waitEnabled('on')).toBe(true)
    expect(waitEnabled('off')).toBe(false)
  })
})

describe('pickCurrentExerciseId', () => {
  it('returns the first inProgress exercise', () => {
    expect(
      pickCurrentExerciseId([
        { exerciseId: 'a', state: MasteryState.Mastered },
        { exerciseId: 'b', state: MasteryState.InProgress },
        { exerciseId: 'c', state: MasteryState.Locked },
      ]),
    ).toBe('b')
  })
  it('falls back to the last exercise when all are mastered', () => {
    expect(
      pickCurrentExerciseId([
        { exerciseId: 'a', state: MasteryState.Mastered },
        { exerciseId: 'b', state: MasteryState.Mastered },
      ]),
    ).toBe('b')
  })
})
