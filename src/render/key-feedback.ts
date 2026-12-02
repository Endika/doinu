export type KeyFeedback = 'correct' | 'wrong' | 'free' | 'guide' | 'idle'

/**
 * What a key shows right now.
 *   correct = pressed and expected
 *   wrong   = pressed while other notes were expected
 *   free    = pressed with nothing expected
 *   guide   = not pressed but expected ("press me")
 */
export function keyFeedback(active: boolean, expected: boolean, anyExpected: boolean): KeyFeedback {
  if (active && expected) return 'correct'
  if (active && anyExpected) return 'wrong'
  if (active) return 'free'
  if (expected) return 'guide'
  return 'idle'
}
