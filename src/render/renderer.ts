import type { FrameState } from '../engine/engine'
import type { Target } from '../engine/chart'
import { noteFromMidi } from '../core/note'
import { colorForPitchClass } from './colors'
import {
  barCornerRadius,
  barHeight,
  barRect,
  fingerPlacement,
  isBarVisible,
  noteY,
  type GeometryConfig,
} from './falling-notes'

export class Renderer {
  private readonly ctx: CanvasRenderingContext2D | null
  private readonly cfg: GeometryConfig
  private rafId: number | null = null

  constructor(ctx: CanvasRenderingContext2D | null, cfg: GeometryConfig) {
    this.ctx = ctx
    this.cfg = cfg
  }

  start(getFrame: () => FrameState): void {
    if (this.rafId !== null) return
    const loop = (): void => {
      this.draw(getFrame())
      this.rafId = requestAnimationFrame(loop)
    }
    this.rafId = requestAnimationFrame(loop)
  }

  stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
  }

  draw(frame: FrameState): void {
    const ctx = this.ctx
    if (!ctx) return

    const canvas = ctx.canvas
    const w = canvas.width
    const h = canvas.height

    ctx.clearRect(0, 0, w, h)

    for (const t of frame.targets) {
      this.drawBar(ctx, t, frame.nowMs, w, h)
    }

    this.drawHitLine(ctx, w)
  }

  private drawBar(
    ctx: CanvasRenderingContext2D,
    t: Target,
    nowMs: number,
    canvasWidth: number,
    canvasHeight: number,
  ): void {
    const height = barHeight(t.durMs, this.cfg.pxPerMs)
    const bottomY = noteY(t, nowMs, this.cfg)
    const topY = bottomY - height

    if (!isBarVisible(topY, bottomY, canvasHeight)) return

    const { x, width } = barRect(t.midi, canvasWidth)
    const color = colorForPitchClass(noteFromMidi(t.midi).pitchClass)

    ctx.save()
    // Both hands are vivid (keep the pitch colour as the learning cue). The hands
    // are told apart by a border, not by dimness: the left hand gets a bold white
    // outline so it stays clearly visible.
    ctx.globalAlpha = t.hand === 'R' ? 0.97 : 0.92
    ctx.fillStyle = color
    this.roundedRect(ctx, x, topY, width, height, barCornerRadius(width, height))
    ctx.fill()
    if (t.hand === 'L') {
      ctx.globalAlpha = 1
      ctx.lineWidth = 3
      ctx.strokeStyle = '#ffffff'
      ctx.stroke()
    }
    ctx.restore()

    if (t.finger === undefined) return
    const placement = fingerPlacement({ width, height, topY, bottomY }, canvasHeight)
    if (placement) this.drawFinger(ctx, t.finger, x + width / 2, placement.centreY, placement.size)
  }

  /**
   * The finger number, drawn on the falling bar. A white digit with a dark
   * outline stays readable on every pitch colour.
   */
  private drawFinger(
    ctx: CanvasRenderingContext2D,
    finger: number,
    cx: number,
    cy: number,
    size: number,
  ): void {
    const label = String(finger)
    ctx.save()
    ctx.font = `800 ${Math.round(size)}px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    ctx.lineWidth = Math.max(3, size * 0.3)
    ctx.strokeStyle = 'rgba(28, 16, 58, 0.92)'
    ctx.strokeText(label, cx, cy)
    ctx.fillStyle = '#ffffff'
    ctx.fillText(label, cx, cy)
    ctx.restore()
  }

  private drawHitLine(ctx: CanvasRenderingContext2D, canvasWidth: number): void {
    ctx.save()
    ctx.strokeStyle = '#ffffff'
    ctx.globalAlpha = 0.8
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(0, this.cfg.hitLineY)
    ctx.lineTo(canvasWidth, this.cfg.hitLineY)
    ctx.stroke()
    ctx.restore()
  }

  private roundedRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number,
  ): void {
    ctx.beginPath()
    ctx.moveTo(x + radius, y)
    ctx.arcTo(x + width, y, x + width, y + height, radius)
    ctx.arcTo(x + width, y + height, x, y + height, radius)
    ctx.arcTo(x, y + height, x, y, radius)
    ctx.arcTo(x, y, x + width, y, radius)
    ctx.closePath()
  }
}
