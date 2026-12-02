import { describe, it, expect } from 'vitest'
import {
  detectPitchHz,
  detectPitchMidi,
  freqToMidi,
  rms,
  analyzeFrame,
} from '../../src/core/pitch-detect'

const SR = 44100
const N = 2048 // ~46 ms frame at 44.1 kHz (what an AnalyserNode fftSize=2048 gives)

function sine(freqHz: number, amp = 0.5, n = N, sr = SR): Float32Array {
  const buf = new Float32Array(n)
  for (let i = 0; i < n; i++) buf[i] = amp * Math.sin((2 * Math.PI * freqHz * i) / sr)
  return buf
}

// A more piano-like tone: fundamental + a couple of harmonics (octave errors test).
function tone(freqHz: number, n = N, sr = SR): Float32Array {
  const buf = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const t = i / sr
    buf[i] =
      0.5 * Math.sin(2 * Math.PI * freqHz * t) +
      0.25 * Math.sin(2 * Math.PI * 2 * freqHz * t) +
      0.12 * Math.sin(2 * Math.PI * 3 * freqHz * t)
  }
  return buf
}

describe('freqToMidi', () => {
  it('maps A4=440 to 69 and middle C to 60', () => {
    expect(freqToMidi(440)).toBe(69)
    expect(freqToMidi(261.626)).toBe(60)
  })
})

describe('detectPitchHz on pure sines across the piano range', () => {
  const cases: [string, number, number][] = [
    ['C3', 130.813, 48],
    ['C4 (middle)', 261.626, 60],
    ['E4', 329.628, 64],
    ['A4', 440.0, 69],
    ['A5', 880.0, 81],
    ['C6', 1046.5, 84],
  ]
  for (const [name, hz, midi] of cases) {
    it(`detects ${name} (${hz} Hz) within a few cents`, () => {
      const f = detectPitchHz(sine(hz), SR)
      expect(f).not.toBeNull()
      expect(Math.abs((f as number) - hz)).toBeLessThan(hz * 0.01) // <1% error
      expect(detectPitchMidi(sine(hz), SR)).toBe(midi)
    })
  }
})

describe('detectPitchMidi on harmonically rich (piano-like) tones', () => {
  it('reports the FUNDAMENTAL, not an octave, with overtones present', () => {
    expect(detectPitchMidi(tone(261.626), SR)).toBe(60) // C4
    expect(detectPitchMidi(tone(440), SR)).toBe(69) // A4
  })
})

describe('silence and noise gating', () => {
  it('returns null on silence', () => {
    expect(detectPitchHz(new Float32Array(N), SR)).toBeNull()
  })
  it('returns null on a sub-threshold (too quiet) tone', () => {
    expect(detectPitchHz(sine(440, 0.001), SR)).toBeNull()
  })
})

describe('rms and analyzeFrame', () => {
  it('rms of a 0.5-amplitude sine is ~0.354, silence is 0', () => {
    expect(rms(sine(440, 0.5))).toBeCloseTo(0.5 / Math.SQRT2, 2)
    expect(rms(new Float32Array(N))).toBe(0)
  })
  it('analyzeFrame returns loudness + pitch together', () => {
    const a = analyzeFrame(sine(440), SR)
    expect(a.rms).toBeCloseTo(0.5 / Math.SQRT2, 2)
    expect(a.midi).toBe(69)
    const s = analyzeFrame(new Float32Array(N), SR)
    expect(s).toEqual({ rms: 0, hz: null, midi: null })
  })
})

describe('detectPitchHz range edges', () => {
  it('keeps a frame whose loudness equals minRms', () => {
    const buf = sine(440)
    expect(detectPitchHz(buf, SR, { minRms: rms(buf) })).not.toBeNull()
  })

  it('keeps a pitch exactly at maxHz', () => {
    const f = detectPitchHz(sine(440), SR) as number
    expect(detectPitchHz(sine(440), SR, { maxHz: f })).toBe(f)
  })

  it('rejects a pitch just above maxHz', () => {
    expect(detectPitchHz(sine(440), SR, { maxHz: 439 })).toBeNull()
  })

  it('reads a tone above maxHz as its subharmonic inside the range', () => {
    expect(detectPitchHz(sine(1500), SR)).toBeCloseTo(750.08, 1)
  })

  it('clamps a tone just below minHz to the floor of the search range', () => {
    expect(detectPitchHz(sine(64), SR)).toBeCloseTo(65.1403, 3)
  })

  it('refines a low pitch by parabolic interpolation', () => {
    expect(detectPitchHz(sine(65.05), SR)).toBeCloseTo(65.05, 2)
    expect(detectPitchHz(sine(65.1), SR)).toBeCloseTo(65.1, 2)
  })

  it('limits the search to half the frame length', () => {
    expect(detectPitchHz(sine(70, 0.5, 1000), SR)).toBeNull()
  })

  it('finds a pitch in a short frame when its period fits', () => {
    expect(detectPitchHz(sine(100, 0.5, 1000), SR)).toBeCloseTo(100, 0)
  })

  it('returns null when the frame is too short for any lag', () => {
    expect(detectPitchHz(sine(440, 0.5, 60), SR)).toBeNull()
  })

  it('finds no pitch in a constant loud frame, whatever the maxHz', () => {
    expect(detectPitchHz(new Float32Array(N).fill(0.5), SR, { maxHz: 1e6 })).toBeNull()
  })

  it('maps no pitch to a null midi in detectPitchMidi', () => {
    expect(detectPitchMidi(new Float32Array(N), SR)).toBeNull()
  })
})
