import { noteFromMidi } from '../core/note'
import { colorForPitchClass } from './colors'
import { keyFeedback, type KeyFeedback } from './key-feedback'
import {
  KEYBOARD_HIGH,
  KEYBOARD_LOW,
  drawnKeys,
  midiRange,
  type KeyBounds,
} from './keyboard-layout'

export interface KeyboardConfig {
  midiLow: number
  midiHigh: number
}

const DEFAULT_CONFIG: KeyboardConfig = { midiLow: KEYBOARD_LOW, midiHigh: KEYBOARD_HIGH }

const FEEDBACK_GREEN = '#34d399'
const FEEDBACK_AMBER = '#f59e0b'

export class Keyboard {
  private readonly ctx: CanvasRenderingContext2D | null
  private readonly cfg: KeyboardConfig

  constructor(ctx: CanvasRenderingContext2D | null, cfg: KeyboardConfig = DEFAULT_CONFIG) {
    this.ctx = ctx
    this.cfg = cfg
  }

  /** Every midi note on this keyboard, low to high (the keys a player can press). */
  notes(): number[] {
    return midiRange(this.cfg.midiLow, this.cfg.midiHigh)
  }

  /**
   * @param activeNotes   midi notes currently held down.
   * @param expectedNotes midi notes whose hit window is open right now (the keys
   *                      the learner should press). Drives correct/wrong/guide feedback.
   */
  draw(activeNotes: Set<number>, expectedNotes: Set<number> = new Set()): void {
    const ctx = this.ctx
    if (!ctx) return

    const { width, height } = ctx.canvas
    ctx.clearRect(0, 0, width, height)

    for (const key of drawnKeys(width, height, this.cfg.midiLow, this.cfg.midiHigh)) {
      const feedback = keyFeedback(
        activeNotes.has(key.midi),
        expectedNotes.has(key.midi),
        expectedNotes.size > 0,
      )
      this.drawKey(ctx, key, feedback)
    }
  }

  private drawKey(ctx: CanvasRenderingContext2D, key: KeyBounds, feedback: KeyFeedback): void {
    const pitchColor = colorForPitchClass(noteFromMidi(key.midi).pitchClass)
    const glow = {
      correct: FEEDBACK_GREEN,
      wrong: FEEDBACK_AMBER,
      free: pitchColor,
      guide: pitchColor,
    }
    const glowColor = feedback === 'idle' ? null : glow[feedback]

    ctx.save()
    ctx.globalAlpha = feedback === 'guide' ? 0.85 : 1
    if (glowColor) {
      ctx.shadowColor = glowColor
      ctx.shadowBlur = 18
    }
    ctx.fillStyle = glowColor ?? (key.isBlack ? '#1a1a1a' : '#f5f5f5')
    ctx.fillRect(key.x, 0, key.width, key.height)

    ctx.shadowBlur = 0
    ctx.globalAlpha = 1
    ctx.lineWidth = 1
    ctx.strokeStyle = key.isBlack ? '#000000' : '#999999'
    ctx.strokeRect(key.x, 0, key.width, key.height)
    ctx.restore()
  }
}
