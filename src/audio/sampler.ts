/**
 * Grand-piano sample playback for `Synth`.
 *
 * Nothing is fetched or decoded at startup. When a chart or a listen-and-repeat
 * exercise starts, `preload` loads just the notes it uses, so the whole piece
 * plays with one timbre. Any other key loads on its first `noteOn`, which
 * returns false so `Synth` sounds its oscillator for that one press. Only the
 * notes actually used are ever held in memory, and a missing or undecodable
 * file simply keeps the oscillator for that note.
 */

import { SampleBank, voiceGain } from './sample-bank'

const ATTACK_S = 0.005
/** Samples ring, so let a released key fade a little longer than the oscillator. */
const RELEASE_S = 0.25

interface Voice {
  source: AudioBufferSourceNode
  gain: GainNode
}

const fetchBytes = (url: string): Promise<ArrayBuffer> =>
  fetch(url).then((res) => {
    if (!res.ok) throw new Error(`sample ${url}: ${res.status}`)
    return res.arrayBuffer()
  })

export class Sampler {
  private readonly bank: SampleBank
  private readonly voices = new Map<number, Voice>()

  /**
   * @param urls midi -> sample file.
   * @param load injectable loader so tests never touch the network.
   */
  constructor(
    urls: Record<number, string>,
    load: (url: string) => Promise<ArrayBuffer> = fetchBytes,
  ) {
    this.bank = new SampleBank(urls, load)
  }

  /** True once this midi's sample is decoded and ready to play. */
  isReady(midi: number): boolean {
    return this.bank.get(midi) !== undefined
  }

  /**
   * Load and decode these notes (each file at most once). Resolves when every
   * one is ready or has failed; it never rejects.
   */
  preload(ctx: AudioContext, midis: Iterable<number>): Promise<void> {
    return this.bank.preload(midis, (bytes) => ctx.decodeAudioData(bytes))
  }

  /**
   * Play this midi's sample and return true, or start loading it and return
   * false so the caller plays its own fallback.
   */
  noteOn(ctx: AudioContext, midi: number, velocity: number): boolean {
    const sample = this.bank.get(midi)
    if (!sample) {
      void this.bank.request(midi, (bytes) => ctx.decodeAudioData(bytes))
      return false
    }
    this.noteOff(midi)

    const source = ctx.createBufferSource()
    source.buffer = sample.buffer
    const gain = ctx.createGain()
    const now = ctx.currentTime
    const peak = voiceGain(velocity, sample.scale)
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(peak, now + ATTACK_S)

    source.connect(gain)
    gain.connect(ctx.destination)
    source.start(now)

    const voice: Voice = { source, gain }
    source.onended = () => {
      if (this.voices.get(midi) === voice) this.voices.delete(midi)
    }
    this.voices.set(midi, voice)
    return true
  }

  /** Fade out this midi's sample voice, if one is sounding. */
  noteOff(midi: number): void {
    const voice = this.voices.get(midi)
    if (!voice) return
    this.voices.delete(midi)

    const now = voice.source.context.currentTime
    const { source, gain } = voice
    gain.gain.cancelScheduledValues(now)
    gain.gain.setValueAtTime(gain.gain.value, now)
    gain.gain.linearRampToValueAtTime(0, now + RELEASE_S)
    source.stop(now + RELEASE_S)
  }
}
