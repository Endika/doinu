import { describe, it, expect } from 'vitest'
import { Midi } from '@tonejs/midi'
import {
  parseMidi,
  filterChartByHand,
  chartMode,
  MidiImportError,
  MAX_MIDI_BYTES,
} from '../../src/content/midi-import'
import { Hand } from '../../src/engine/chart'
import { HandSelection } from '../../src/modes/song-mode'

function buildTwoHandMidi(): ArrayBuffer {
  const midi = new Midi()
  const rh = midi.addTrack()
  rh.addNote({ midi: 72, time: 0, duration: 0.5 })
  rh.addNote({ midi: 74, time: 0.5, duration: 0.5 })
  const lh = midi.addTrack()
  lh.addNote({ midi: 48, time: 0, duration: 1 })
  return midi.toArray().buffer as ArrayBuffer
}

function buildSingleTrackMidi(): ArrayBuffer {
  const midi = new Midi()
  const t = midi.addTrack()
  t.addNote({ midi: 64, time: 0, duration: 0.5 }) // >=60 -> right
  t.addNote({ midi: 50, time: 0.5, duration: 0.5 }) // <60 -> left
  return midi.toArray().buffer as ArrayBuffer
}

function buildOutOfRangeMidi(): ArrayBuffer {
  const midi = new Midi()
  const t = midi.addTrack()
  t.addNote({ midi: 12, time: 0, duration: 0.5 }) // far below 36
  t.addNote({ midi: 120, time: 0.5, duration: 0.5 }) // far above 96
  return midi.toArray().buffer as ArrayBuffer
}

describe('parseMidi', () => {
  it('splits into right (higher) and left (lower) hands', () => {
    const s = parseMidi(buildTwoHandMidi(), 'song')
    expect(s.hasLeft).toBe(true)
    expect(s.chart.targets.some((t) => t.hand === Hand.Right && t.midi === 72)).toBe(true)
    expect(s.chart.targets.some((t) => t.hand === Hand.Left && t.midi === 48)).toBe(true)
    // sorted by start
    const starts = s.chart.targets.map((t) => t.startMs)
    expect(starts).toEqual([...starts].sort((a, b) => a - b))
  })

  it('splits a single track by pitch (>=60 right, <60 left)', () => {
    const s = parseMidi(buildSingleTrackMidi(), 'song')
    expect(s.chart.targets.find((t) => t.midi === 64)?.hand).toBe(Hand.Right)
    expect(s.chart.targets.find((t) => t.midi === 50)?.hand).toBe(Hand.Left)
    expect(s.hasLeft).toBe(true)
  })

  it('clamps out-of-range notes into [36, 96] by octave transposition', () => {
    const s = parseMidi(buildOutOfRangeMidi(), 'song')
    for (const t of s.chart.targets) {
      expect(t.midi).toBeGreaterThanOrEqual(36)
      expect(t.midi).toBeLessThanOrEqual(96)
    }
  })

  it('uses the file name fallback and trims the title', () => {
    const s = parseMidi(buildTwoHandMidi(), 'my-tune')
    expect(s.title.length).toBeGreaterThan(0)
    expect(s.title.length).toBeLessThanOrEqual(60)
  })

  it('enforces a minimum note duration', () => {
    const s = parseMidi(buildTwoHandMidi(), 'song')
    expect(s.chart.targets.every((t) => t.durMs >= 60)).toBe(true)
  })

  it('rejects oversize input', () => {
    const big = new ArrayBuffer(MAX_MIDI_BYTES + 1)
    expect(() => parseMidi(big, 'x')).toThrow(MidiImportError)
  })

  it('rejects a non-midi buffer', () => {
    expect(() =>
      parseMidi(new TextEncoder().encode('not midi').buffer as ArrayBuffer, 'x'),
    ).toThrow(MidiImportError)
  })

  it('filterChartByHand keeps only the selected hand', () => {
    const s = parseMidi(buildTwoHandMidi(), 'song')
    expect(
      filterChartByHand(s.chart, HandSelection.Left).targets.every((t) => t.hand === Hand.Left),
    ).toBe(true)
    expect(
      filterChartByHand(s.chart, HandSelection.Right).targets.every((t) => t.hand === Hand.Right),
    ).toBe(true)
    expect(filterChartByHand(s.chart, HandSelection.Both).targets.length).toBe(
      s.chart.targets.length,
    )
  })

  it('chartMode wraps a prebuilt chart into a runnable Mode', () => {
    const s = parseMidi(buildTwoHandMidi(), 'song')
    const mode = chartMode(s.chart)
    expect(mode.buildChart()).toBe(s.chart)
    expect(
      mode.evaluate({ accuracy: 0.8, meanTimingDevMs: 0, meanFindMs: 0, tempoBpm: 0 }).passed,
    ).toBe(true)
    expect(
      mode.evaluate({ accuracy: 0.5, meanTimingDevMs: 0, meanFindMs: 0, tempoBpm: 0 }).passed,
    ).toBe(false)
  })
})

type NoteSpec = [midi: number, time: number, duration: number]

function buildMidi(tracks: NoteSpec[][], opts: { name?: string; bpm?: number } = {}): ArrayBuffer {
  const midi = new Midi()
  if (opts.name !== undefined) midi.name = opts.name
  if (opts.bpm !== undefined) midi.header.setTempo(opts.bpm)
  for (const notes of tracks) {
    const t = midi.addTrack()
    for (const [m, time, duration] of notes) t.addNote({ midi: m, time, duration })
  }
  return midi.toArray().buffer as ArrayBuffer
}

const handsByMidi = (s: ReturnType<typeof parseMidi>) =>
  s.chart.targets.map((t) => [t.midi, t.hand])

describe('parseMidi octave clamping', () => {
  it.each([
    [36, 36],
    [96, 96],
    [35, 47],
    [97, 85],
    [13, 37],
    [119, 95],
  ])('maps midi %i to %i', (input, expected) => {
    const s = parseMidi(buildMidi([[[input, 0, 1]]]), 'x')
    expect(s.chart.targets[0].midi).toBe(expected)
  })
})

describe('parseMidi input limits', () => {
  it('reports oversize input as too large', () => {
    expect(() => parseMidi(new ArrayBuffer(MAX_MIDI_BYTES + 1), 'x')).toThrow('File too large')
  })

  it('accepts input of exactly the size limit as a size-wise valid buffer', () => {
    expect(() => parseMidi(new ArrayBuffer(MAX_MIDI_BYTES), 'x')).toThrow('Not a valid MIDI file')
  })

  it('rejects a file with no tracks', () => {
    expect(() => parseMidi(buildMidi([]), 'x')).toThrow('No notes in this MIDI file')
  })

  it('rejects a file whose only track is empty', () => {
    expect(() => parseMidi(buildMidi([[]]), 'x')).toThrow('No notes in this MIDI file')
  })

  it('caps the imported targets at 2000', () => {
    const notes: NoteSpec[] = Array.from({ length: 2001 }, (_, i) => [60, i * 0.01, 0.01])
    expect(parseMidi(buildMidi([notes]), 'x').chart.targets).toHaveLength(2000)
  })
})

describe('parseMidi hand split', () => {
  it('ignores empty tracks when deciding the split mode', () => {
    const s = parseMidi(buildMidi([[], [[72, 0, 1]]]), 'x')
    expect(handsByMidi(s)).toEqual([[72, Hand.Right]])
  })

  it('assigns the hand by track when there are two note tracks, regardless of pitch', () => {
    const s = parseMidi(
      buildMidi([
        [[80, 0, 1]],
        [
          [65, 1, 1],
          [66, 2, 1],
        ],
      ]),
      'x',
    )
    expect(handsByMidi(s)).toEqual([
      [80, Hand.Right],
      [65, Hand.Left],
      [66, Hand.Left],
    ])
  })

  it('picks the track with the highest average pitch as right hand even when it comes later', () => {
    const s = parseMidi(
      buildMidi([
        [
          [50, 0, 1],
          [50, 1, 1],
          [50, 2, 1],
        ],
        [[72, 3, 1]],
      ]),
      'x',
    )
    expect(handsByMidi(s)).toEqual([
      [50, Hand.Left],
      [50, Hand.Left],
      [50, Hand.Left],
      [72, Hand.Right],
    ])
  })

  it('keeps the first track as right hand when averages tie', () => {
    const s = parseMidi(buildMidi([[[60, 0, 1]], [[60, 1, 1]]]), 'x')
    expect(handsByMidi(s)).toEqual([
      [60, Hand.Right],
      [60, Hand.Left],
    ])
  })

  it('sends middle C of a single track to the right hand and the note below to the left', () => {
    const s = parseMidi(
      buildMidi([
        [
          [60, 0, 1],
          [59, 1, 1],
        ],
      ]),
      'x',
    )
    expect(handsByMidi(s)).toEqual([
      [60, Hand.Right],
      [59, Hand.Left],
    ])
  })

  it('reports hasLeft false when every note is right hand', () => {
    expect(parseMidi(buildMidi([[[72, 0, 1]]]), 'x').hasLeft).toBe(false)
  })
})

describe('parseMidi targets', () => {
  it('numbers ids in order and converts seconds to milliseconds', () => {
    const s = parseMidi(
      buildMidi([
        [
          [60, 0, 0.5],
          [62, 0.5, 0.25],
        ],
      ]),
      'x',
    )
    expect(s.chart.targets.map((t) => t.id)).toEqual(['m0', 'm1'])
    expect(s.chart.targets[1].startMs).toBeCloseTo(500, 3)
    expect(s.chart.targets[1].durMs).toBeCloseTo(250, 3)
  })

  it('floors very short durations at 60 ms', () => {
    const s = parseMidi(buildMidi([[[60, 0, 0.01]]]), 'x')
    expect(s.chart.targets[0].durMs).toBe(60)
  })
})

describe('parseMidi tempo', () => {
  it('reads the file tempo', () => {
    expect(parseMidi(buildMidi([[[60, 0, 1]]], { bpm: 90 }), 'x').chart.bpm).toBeCloseTo(90, 2)
  })

  it('defaults to 100 bpm without a tempo', () => {
    expect(parseMidi(buildMidi([[[60, 0, 1]]]), 'x').chart.bpm).toBe(100)
  })
})

describe('parseMidi title', () => {
  const song: NoteSpec[][] = [[[60, 0, 1]]]

  it('prefers the name stored in the file', () => {
    expect(parseMidi(buildMidi(song, { name: 'Embedded' }), 'fallback').title).toBe('Embedded')
  })

  it('falls back to the given title when the file has no name', () => {
    expect(parseMidi(buildMidi(song), 'fallback').title).toBe('fallback')
  })

  it('falls back to a generic title when both are empty', () => {
    expect(parseMidi(buildMidi(song), '').title).toBe('Imported song')
  })

  it('uses the generic title when the name is only whitespace', () => {
    expect(parseMidi(buildMidi(song, { name: '   ' }), '').title).toBe('Imported song')
  })

  it('trims surrounding whitespace', () => {
    expect(parseMidi(buildMidi(song), '  spaced  ').title).toBe('spaced')
  })

  it('cuts the title to 60 characters', () => {
    expect(parseMidi(buildMidi(song), 'a'.repeat(70)).title).toBe('a'.repeat(60))
  })
})

describe('filterChartByHand targets', () => {
  const chart = {
    bpm: 80,
    targets: [
      { id: 'a', midi: 72, startMs: 0, durMs: 100, hand: Hand.Right },
      { id: 'b', midi: 48, startMs: 100, durMs: 100, hand: Hand.Left },
    ],
  }

  it('returns exactly the right-hand targets with the same bpm', () => {
    expect(filterChartByHand(chart, HandSelection.Right)).toEqual({
      bpm: 80,
      targets: [chart.targets[0]],
    })
  })

  it('returns exactly the left-hand targets with the same bpm', () => {
    expect(filterChartByHand(chart, HandSelection.Left)).toEqual({
      bpm: 80,
      targets: [chart.targets[1]],
    })
  })

  it('returns the very same chart for both hands', () => {
    expect(filterChartByHand(chart, HandSelection.Both)).toBe(chart)
  })
})

describe('chartMode verdict', () => {
  it('passes at exactly 60 percent accuracy and reports the accuracy', () => {
    const mode = chartMode({ bpm: 80, targets: [] })
    expect(
      mode.evaluate({ accuracy: 0.6, meanTimingDevMs: 0, meanFindMs: 0, tempoBpm: 0 }),
    ).toEqual({ passed: true, accuracy: 0.6 })
  })
})
