import { staffLayout } from './staff-layout'

/**
 * Minimal treble-staff renderer for the reading lessons: five lines, a clef hint,
 * and ONE note head at the position for a given pitch (with a ledger line for
 * middle C). The note head is a NEUTRAL colour on purpose — the child must read
 * the position, not match the pitch colour to a glowing key.
 */
export class Staff {
  constructor(private readonly ctx: CanvasRenderingContext2D | null) {}

  /** Clear and draw the staff with one note head at `targetMidi`. */
  draw(targetMidi: number): void {
    const ctx = this.ctx
    if (!ctx) return
    const { width, height } = ctx.canvas
    ctx.clearRect(0, 0, width, height)

    const layout = staffLayout(width, height, targetMidi)
    const { gap, x0, x1, noteX } = layout

    ctx.strokeStyle = '#5b4b8a'
    ctx.lineWidth = layout.lineWidth
    for (const y of layout.lineYs) this.horizontalLine(ctx, x0, x1, y)

    // Treble-clef hint (decorative; font support varies but it is non-essential).
    ctx.fillStyle = '#5b4b8a'
    ctx.font = `${gap * 4}px serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('𝄞', x0 - gap * 0.2, layout.midY)

    for (const y of layout.ledgerYs)
      this.horizontalLine(ctx, noteX - gap * 0.95, noteX + gap * 0.95, y)

    // Neutral note head (no pitch colour — reading, not colour-matching).
    ctx.fillStyle = '#2a1f55'
    ctx.beginPath()
    ctx.ellipse(noteX, layout.noteY, gap * 0.62, gap * 0.5, -0.35, 0, Math.PI * 2)
    ctx.fill()
  }

  private horizontalLine(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number): void {
    ctx.beginPath()
    ctx.moveTo(x0, y)
    ctx.lineTo(x1, y)
    ctx.stroke()
  }
}
