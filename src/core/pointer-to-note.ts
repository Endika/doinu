import { InputEventType, type InputEvent } from './events'

export interface NoteChange {
  note: number
  type: InputEventType
}

/**
 * Which note each pointer (finger, mouse) currently holds, and the note on/off
 * changes its gestures produce. Several pointers at once make chords.
 */
export class PointerNotes {
  private readonly held = new Map<number, number>()

  /** A pointer lands on a key. */
  press(pointerId: number, note: number): NoteChange[] {
    this.held.set(pointerId, note)
    return [{ note, type: InputEventType.On }]
  }

  /**
   * A held pointer moves. Glissando: sliding onto another key stops the old note
   * and starts the new one. `noteAt` is only asked for a pointer that holds a note.
   */
  slide(pointerId: number, noteAt: () => number | null): NoteChange[] {
    const previous = this.held.get(pointerId)
    if (previous === undefined) return []
    const note = noteAt()
    if (note === null || note === previous) return []
    this.held.set(pointerId, note)
    return [
      { note: previous, type: InputEventType.Off },
      { note, type: InputEventType.On },
    ]
  }

  /** A pointer lifts. */
  release(pointerId: number): NoteChange[] {
    const note = this.held.get(pointerId)
    if (note === undefined) return []
    this.held.delete(pointerId)
    return [{ note, type: InputEventType.Off }]
  }

  /** Lift every pointer, so no note keeps sounding. */
  releaseAll(): NoteChange[] {
    const changes = [...this.held.values()].map((note) => ({ note, type: InputEventType.Off }))
    this.held.clear()
    return changes
  }
}

/** The input event for a note change: taps play at a fixed velocity of 100. */
export function toInputEvent(change: NoteChange, time: number): InputEvent {
  return {
    note: change.note,
    type: change.type,
    time,
    velocity: change.type === InputEventType.On ? 100 : 0,
  }
}
