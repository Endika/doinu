/** Peak level of the `Synth` oscillator at full velocity; samples are scaled to match it. */
const OSCILLATOR_PEAK = 0.3

export type Decode = (bytes: ArrayBuffer) => Promise<AudioBuffer>

export interface Sample {
  buffer: AudioBuffer
  /** Gain that brings this buffer's peak to OSCILLATOR_PEAK at velocity 1. */
  scale: number
}

/** Largest absolute sample value across all channels. */
export function bufferPeak(buffer: AudioBuffer): number {
  let peak = 0
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    for (const v of buffer.getChannelData(c)) peak = Math.max(peak, Math.abs(v))
  }
  return peak
}

/** Gain for a sample voice: velocity (clamped to 0..1) times the sample's scale. */
export function voiceGain(velocity: number, scale: number): number {
  return Math.max(0, Math.min(1, velocity)) * scale
}

/**
 * The decoded samples, loaded on demand. Each note's file is requested at most
 * once; a missing or undecodable file simply leaves that note without a sample.
 */
export class SampleBank {
  private readonly samples = new Map<number, Sample>()
  /** Notes whose file was requested, by midi; settles once it is loaded or has failed. */
  private readonly requested = new Map<number, Promise<void>>()

  /**
   * @param urls midi -> sample file.
   * @param load fetches a file's bytes (injectable so tests never touch the network).
   */
  constructor(
    private readonly urls: Record<number, string>,
    private readonly load: (url: string) => Promise<ArrayBuffer>,
  ) {}

  get(midi: number): Sample | undefined {
    return this.samples.get(midi)
  }

  /**
   * Start loading this midi's file once, decoding it with `decode`; returns the
   * pending load, if there is a file.
   */
  request(midi: number, decode: Decode): Promise<void> | undefined {
    const url = this.urls[midi]
    if (url === undefined) return undefined
    const existing = this.requested.get(midi)
    if (existing) return existing
    const loading = this.load(url)
      .then(decode)
      .then((buffer) => {
        const peak = bufferPeak(buffer)
        if (peak > 0) this.samples.set(midi, { buffer, scale: OSCILLATOR_PEAK / peak })
      })
      .catch(() => {
        // Missing or undecodable file: this note keeps using the oscillator.
      })
    this.requested.set(midi, loading)
    return loading
  }

  /** Request every distinct note; resolves when each is ready or has failed, never rejects. */
  preload(midis: Iterable<number>, decode: Decode): Promise<void> {
    return Promise.all([...new Set(midis)].map((midi) => this.request(midi, decode))).then(
      () => undefined,
    )
  }
}
