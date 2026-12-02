import { describe, it, expect } from 'vitest'
import { PointerNotes, toInputEvent } from '../../src/core/pointer-to-note'
import { InputEventType } from '../../src/core/events'

const on = (note: number) => ({ note, type: InputEventType.On })
const off = (note: number) => ({ note, type: InputEventType.Off })

describe('PointerNotes.press', () => {
  it('starts the pressed note', () => {
    expect(new PointerNotes().press(1, 60)).toEqual([on(60)])
  })
})

describe('PointerNotes.slide', () => {
  it('stops the old note and starts the new one when a held pointer moves onto another key', () => {
    const pointers = new PointerNotes()
    pointers.press(1, 60)
    expect(pointers.slide(1, () => 62)).toEqual([off(60), on(62)])
  })
  it('keeps sliding from the latest key', () => {
    const pointers = new PointerNotes()
    pointers.press(1, 60)
    pointers.slide(1, () => 62)
    expect(pointers.slide(1, () => 64)).toEqual([off(62), on(64)])
    expect(pointers.release(1)).toEqual([off(64)])
  })
  it('does nothing while the pointer stays on its key', () => {
    const pointers = new PointerNotes()
    pointers.press(1, 60)
    expect(pointers.slide(1, () => 60)).toEqual([])
  })
  it('does nothing when the pointer slides off every key, and keeps holding the old note', () => {
    const pointers = new PointerNotes()
    pointers.press(1, 60)
    expect(pointers.slide(1, () => null)).toEqual([])
    expect(pointers.release(1)).toEqual([off(60)])
  })
  it('ignores a pointer that holds nothing, without looking up a key', () => {
    const asked: string[] = []
    const changes = new PointerNotes().slide(1, () => {
      asked.push('asked')
      return 62
    })
    expect(changes).toEqual([])
    expect(asked).toEqual([])
  })
  it('moves each pointer on its own', () => {
    const pointers = new PointerNotes()
    pointers.press(1, 60)
    pointers.press(2, 64)
    expect(pointers.slide(2, () => 65)).toEqual([off(64), on(65)])
    expect(pointers.release(1)).toEqual([off(60)])
  })
})

describe('PointerNotes.release', () => {
  it('stops the note the pointer held', () => {
    const pointers = new PointerNotes()
    pointers.press(1, 60)
    expect(pointers.release(1)).toEqual([off(60)])
  })
  it('stops it only once', () => {
    const pointers = new PointerNotes()
    pointers.press(1, 60)
    pointers.release(1)
    expect(pointers.release(1)).toEqual([])
  })
  it('ignores a pointer that holds nothing', () => {
    expect(new PointerNotes().release(7)).toEqual([])
  })
  it('stops the latest note of a pointer pressed twice', () => {
    const pointers = new PointerNotes()
    pointers.press(1, 60)
    pointers.press(1, 62)
    expect(pointers.release(1)).toEqual([off(62)])
  })
})

describe('PointerNotes.releaseAll', () => {
  it('stops every held note, in the order pressed', () => {
    const pointers = new PointerNotes()
    pointers.press(1, 60)
    pointers.press(2, 64)
    expect(pointers.releaseAll()).toEqual([off(60), off(64)])
  })
  it('leaves nothing held', () => {
    const pointers = new PointerNotes()
    pointers.press(1, 60)
    pointers.releaseAll()
    expect(pointers.releaseAll()).toEqual([])
    expect(pointers.release(1)).toEqual([])
  })
  it('is empty when nothing is held', () => {
    expect(new PointerNotes().releaseAll()).toEqual([])
  })
})

describe('toInputEvent', () => {
  it('plays a note-on at velocity 100', () => {
    expect(toInputEvent(on(60), 12.5)).toEqual({
      note: 60,
      type: InputEventType.On,
      time: 12.5,
      velocity: 100,
    })
  })
  it('gives a note-off velocity 0', () => {
    expect(toInputEvent(off(60), 30)).toEqual({
      note: 60,
      type: InputEventType.Off,
      time: 30,
      velocity: 0,
    })
  })
})
