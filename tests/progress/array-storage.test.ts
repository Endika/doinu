import { describe, it, expect } from 'vitest'
import { readArray, writeArray } from '../../src/progress/array-storage'
import { FakeStorage } from '../helpers/fake-storage'

describe('readArray', () => {
  it('returns the stored array', () => {
    const storage = new FakeStorage()
    storage.setItem('k', '[1,2]')
    expect(readArray<number>(storage, 'k')).toEqual([1, 2])
  })

  it('returns an empty array for a missing key', () => {
    expect(readArray(new FakeStorage(), 'k')).toEqual([])
  })

  it('returns an empty array when the stored value is not an array', () => {
    const storage = new FakeStorage()
    storage.setItem('k', '{"a":1}')
    expect(readArray(storage, 'k')).toEqual([])
  })

  it('returns an empty array for corrupt JSON', () => {
    const storage = new FakeStorage()
    storage.setItem('k', '[1,')
    expect(readArray(storage, 'k')).toEqual([])
  })

  it('returns an empty array when the storage throws', () => {
    const storage = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {},
    }
    expect(readArray(storage, 'k')).toEqual([])
  })
})

describe('writeArray', () => {
  it('stores the array as JSON and reports success', () => {
    const storage = new FakeStorage()
    expect(writeArray(storage, 'k', [1, 2])).toBe(true)
    expect(storage.getItem('k')).toBe('[1,2]')
  })

  it('reports failure when the storage throws', () => {
    const storage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota')
      },
    }
    expect(writeArray(storage, 'k', [1])).toBe(false)
  })
})
