import { describe, it, expect, vi, afterEach } from 'vitest'
import { InputSource } from '../../src/core/input-adapter'
import { MidiInputAdapter } from '../../src/core/midi-adapter'
import { FakeMidiAccess } from '../helpers/fake-midi'
describe('midi adapter', () => {
  it('normalizes 0x90/0x80 messages into on/off events', async () => {
    const access = new FakeMidiAccess()
    const a = new MidiInputAdapter(() => Promise.resolve(access as unknown as MIDIAccess))
    const got: string[] = []
    a.onEvent((e) => got.push(`${e.type}:${e.note}`))
    await a.start()
    access.fire([0x90, 60, 100])
    access.fire([0x80, 60, 0])
    expect(got).toEqual(['on:60', 'off:60'])
  })
  it('treats note-on with velocity 0 as note-off', async () => {
    const access = new FakeMidiAccess()
    const a = new MidiInputAdapter(() => Promise.resolve(access as unknown as MIDIAccess))
    const got: string[] = []
    a.onEvent((e) => got.push(`${e.type}:${e.note}`))
    await a.start()
    access.fire([0x90, 64, 0])
    expect(got).toEqual(['off:64'])
  })
})

function setup() {
  const access = new FakeMidiAccess()
  const adapter = new MidiInputAdapter(() => Promise.resolve(access as unknown as MIDIAccess))
  const got: string[] = []
  adapter.onEvent((e) => got.push(`${e.type}:${e.note}:${e.velocity}`))
  return { access, adapter, got }
}

describe('midi adapter details', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('declares itself a polyphonic MIDI source', () => {
    expect(setup().adapter.capabilities).toEqual({ polyphonic: true, source: InputSource.Midi })
  })

  it('requests access from navigator by default', async () => {
    const access = new FakeMidiAccess()
    vi.stubGlobal('navigator', { requestMIDIAccess: () => Promise.resolve(access) })
    const adapter = new MidiInputAdapter()
    const got: string[] = []
    adapter.onEvent((e) => got.push(`${e.type}:${e.note}`))
    await adapter.start()
    access.fire([0x90, 60, 100])
    expect(got).toEqual(['on:60'])
  })

  it('carries the velocity of a note-on', async () => {
    const { access, adapter, got } = setup()
    await adapter.start()
    access.fire([0x90, 60, 77])
    expect(got).toEqual(['on:60:77'])
  })

  it('treats a note-off message as off even with a non-zero velocity', async () => {
    const { access, adapter, got } = setup()
    await adapter.start()
    access.fire([0x80, 60, 100])
    expect(got).toEqual(['off:60:100'])
  })

  it('ignores control-change messages', async () => {
    const { access, adapter, got } = setup()
    await adapter.start()
    access.fire([0xb0, 64, 127])
    expect(got).toEqual([])
  })

  it('ignores messages shorter than three bytes', async () => {
    const { access, adapter, got } = setup()
    await adapter.start()
    access.fire([0x90, 60])
    expect(got).toEqual([])
  })

  it('ignores a message without data', async () => {
    const { access, adapter, got } = setup()
    await adapter.start()
    access.fireWithoutData()
    expect(got).toEqual([])
  })

  it('stops listening to the inputs on stop', async () => {
    const { access, adapter, got } = setup()
    await adapter.start()
    adapter.stop()
    access.fire([0x90, 60, 100])
    expect(got).toEqual([])
    expect(access.input.onmidimessage).toBeNull()
  })

  it('can be stopped before starting and stopped twice', async () => {
    const { adapter } = setup()
    expect(() => adapter.stop()).not.toThrow()
    await adapter.start()
    adapter.stop()
    expect(() => adapter.stop()).not.toThrow()
  })
})
