import { describe, it, expect } from 'vitest'
import { SampleBank, voiceGain } from '../../src/audio/sample-bank'

function fakeBuffer(channels: number[][]): AudioBuffer {
  return {
    numberOfChannels: channels.length,
    getChannelData: (c: number) => {
      if (c >= channels.length) throw new RangeError('no such channel')
      return Float32Array.from(channels[c])
    },
  } as unknown as AudioBuffer
}

const bytes = () => Promise.resolve(new ArrayBuffer(8))

describe('voiceGain', () => {
  it('scales the velocity by the sample scale', () => {
    expect(voiceGain(0.5, 0.4)).toBeCloseTo(0.2)
  })
})

describe('SampleBank', () => {
  it('keeps the decoded buffer scaled so its peak matches the oscillator', async () => {
    const buffer = fakeBuffer([[0.6, -0.2]])
    const bank = new SampleBank({ 60: 'c4.mp3' }, bytes)
    await bank.request(60, () => Promise.resolve(buffer))
    expect(bank.get(60)?.buffer).toBe(buffer)
    expect(bank.get(60)?.scale).toBeCloseTo(0.5)
  })

  it('does not request a note without a file', () => {
    const bank = new SampleBank({ 60: 'c4.mp3' }, bytes)
    expect(bank.request(99, () => Promise.resolve(fakeBuffer([[0.5]])))).toBeUndefined()
  })

  it('loads a file once however often it is requested', async () => {
    let loads = 0
    let decodes = 0
    const bank = new SampleBank({ 60: 'c4.mp3' }, () => {
      loads++
      return bytes()
    })
    const decode = () => {
      decodes++
      return Promise.resolve(fakeBuffer([[0.5]]))
    }
    const first = bank.request(60, decode)
    const second = bank.request(60, decode)
    expect(second).toBe(first)
    await first
    expect(loads).toBe(1)
    expect(decodes).toBe(1)
  })

  it('leaves a note without a sample when its file is silent', async () => {
    const bank = new SampleBank({ 60: 'c4.mp3' }, bytes)
    await bank.request(60, () => Promise.resolve(fakeBuffer([[0, 0]])))
    expect(bank.get(60)).toBeUndefined()
  })

  describe('preload', () => {
    it('resolves even when a file is missing or fails', async () => {
      const bank = new SampleBank({ 60: 'c4.mp3', 61: 'bad.mp3' }, (url) =>
        url === 'bad.mp3' ? Promise.reject(new Error('404')) : bytes(),
      )
      await expect(
        bank.preload([60, 61, 99], () => Promise.resolve(fakeBuffer([[0.5]]))),
      ).resolves.toBeUndefined()
      expect(bank.get(60)).toBeDefined()
      expect(bank.get(61)).toBeUndefined()
    })
  })
})
