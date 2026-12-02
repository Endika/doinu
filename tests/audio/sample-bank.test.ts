import { describe, it, expect } from 'vitest'
import { SampleBank, bufferPeak, voiceGain } from '../../src/audio/sample-bank'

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

describe('bufferPeak', () => {
  it('returns the largest absolute value across channels', () => {
    expect(
      bufferPeak(
        fakeBuffer([
          [0.1, -0.5],
          [0.25, 0.4],
        ]),
      ),
    ).toBeCloseTo(0.5)
  })
  it('reads every channel', () => {
    expect(bufferPeak(fakeBuffer([[0.1], [0.7]]))).toBeCloseTo(0.7)
  })
  it('finds a negative peak as its magnitude', () => {
    expect(bufferPeak(fakeBuffer([[0.2, -0.9, 0.3]]))).toBeCloseTo(0.9)
  })
  it('is zero for a silent or empty buffer', () => {
    expect(bufferPeak(fakeBuffer([[0, 0]]))).toBe(0)
    expect(bufferPeak(fakeBuffer([]))).toBe(0)
  })
})

describe('voiceGain', () => {
  it('scales the velocity by the sample scale', () => {
    expect(voiceGain(0.5, 0.4)).toBeCloseTo(0.2)
  })
  it('caps the velocity at 1', () => {
    expect(voiceGain(2, 0.5)).toBeCloseTo(0.5)
  })
  it('floors the velocity at 0', () => {
    expect(voiceGain(-1, 0.5)).toBe(0)
  })
})

describe('SampleBank', () => {
  it('has no sample before its file is requested', () => {
    const bank = new SampleBank({ 60: 'c4.mp3' }, bytes)
    expect(bank.get(60)).toBeUndefined()
  })

  it('keeps the decoded buffer scaled so its peak matches the oscillator', async () => {
    const buffer = fakeBuffer([[0.6, -0.2]])
    const bank = new SampleBank({ 60: 'c4.mp3' }, bytes)
    await bank.request(60, () => Promise.resolve(buffer))
    expect(bank.get(60)?.buffer).toBe(buffer)
    expect(bank.get(60)?.scale).toBeCloseTo(0.5)
  })

  it('decodes the bytes its loader returned', async () => {
    const loaded = new ArrayBuffer(3)
    const decoded: ArrayBuffer[] = []
    const bank = new SampleBank({ 60: 'c4.mp3' }, () => Promise.resolve(loaded))
    await bank.request(60, (b) => {
      decoded.push(b)
      return Promise.resolve(fakeBuffer([[0.5]]))
    })
    expect(decoded).toEqual([loaded])
  })

  it('asks the loader for the note file', async () => {
    const urls: string[] = []
    const bank = new SampleBank({ 60: 'c4.mp3', 62: 'd4.mp3' }, (url) => {
      urls.push(url)
      return bytes()
    })
    await bank.request(62, () => Promise.resolve(fakeBuffer([[0.5]])))
    expect(urls).toEqual(['d4.mp3'])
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

  it('leaves a note without a sample when its file fails to load', async () => {
    const bank = new SampleBank({ 60: 'bad.mp3' }, () => Promise.reject(new Error('404')))
    await expect(
      bank.request(60, () => Promise.resolve(fakeBuffer([[0.5]]))),
    ).resolves.toBeUndefined()
    expect(bank.get(60)).toBeUndefined()
  })

  it('leaves a note without a sample when its file cannot be decoded', async () => {
    const bank = new SampleBank({ 60: 'c4.mp3' }, bytes)
    await expect(bank.request(60, () => Promise.reject(new Error('bad')))).resolves.toBeUndefined()
    expect(bank.get(60)).toBeUndefined()
  })

  it('leaves a note without a sample when its file is silent', async () => {
    const bank = new SampleBank({ 60: 'c4.mp3' }, bytes)
    await bank.request(60, () => Promise.resolve(fakeBuffer([[0, 0]])))
    expect(bank.get(60)).toBeUndefined()
  })

  describe('preload', () => {
    it('has every note ready when it resolves', async () => {
      const bank = new SampleBank({ 60: 'c4.mp3', 62: 'd4.mp3', 64: 'e4.mp3' }, bytes)
      await bank.preload([60, 62], () => Promise.resolve(fakeBuffer([[0.5]])))
      expect(bank.get(60)).toBeDefined()
      expect(bank.get(62)).toBeDefined()
      expect(bank.get(64)).toBeUndefined()
    })

    it('loads a repeated note once', async () => {
      const urls: string[] = []
      const bank = new SampleBank({ 60: 'c4.mp3', 62: 'd4.mp3' }, (url) => {
        urls.push(url)
        return bytes()
      })
      await bank.preload([60, 62, 60, 62], () => Promise.resolve(fakeBuffer([[0.5]])))
      expect(urls).toEqual(['c4.mp3', 'd4.mp3'])
    })

    it('does not load again a file an earlier request already started', async () => {
      const urls: string[] = []
      const bank = new SampleBank({ 60: 'c4.mp3' }, (url) => {
        urls.push(url)
        return bytes()
      })
      const decode = () => Promise.resolve(fakeBuffer([[0.5]]))
      void bank.request(60, decode)
      await Promise.all([bank.preload([60], decode), bank.preload([60], decode)])
      expect(urls).toEqual(['c4.mp3'])
    })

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

    it('resolves at once for no notes', async () => {
      const bank = new SampleBank({}, bytes)
      await expect(
        bank.preload([], () => Promise.reject(new Error('unused'))),
      ).resolves.toBeUndefined()
    })
  })
})
