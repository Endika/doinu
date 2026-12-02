import { describe, it, expect } from 'vitest'
import {
  buildProgressReport,
  formatReportRow,
  type ExerciseReport,
} from '../../src/progress/progress-summary'
import type { Session } from '../../src/progress/metrics-store'
import type { Exercise } from '../../src/content/curriculum'
import { MasteryState } from '../../src/progress/mastery'

const exercise = (id: string, title: string): Exercise => ({
  id,
  title,
  bpm: 60,
  notes: [60],
  passAccuracy: 0.9,
})

function session(
  accuracy: number,
  meanFindMs: number,
  tempoBpm: number,
  timestamp: number,
): Session {
  return {
    id: `s${timestamp}`,
    exerciseId: 'a',
    timestamp,
    accuracy,
    meanFindMs,
    meanTimingDevMs: 0,
    tempoBpm,
  }
}

describe('buildProgressReport', () => {
  const report = () => {
    const sessions: Record<string, Session[]> = {
      a: [session(0.7, 1500, 60, 1), session(0.95, 900, 90, 2), session(0.9, 800, 70, 3)],
      b: [],
      c: [session(0.5, 400, 50, 4)],
    }
    const states: Record<string, MasteryState> = {
      a: MasteryState.Mastered,
      b: MasteryState.InProgress,
      c: MasteryState.Locked,
    }
    return buildProgressReport(
      [exercise('a', 'A'), exercise('b', 'B'), exercise('c', 'C')],
      (id) => sessions[id],
      (id) => states[id],
    )
  }

  it('builds one row per exercise, in order', () => {
    expect(report().map((r) => [r.exerciseId, r.title])).toEqual([
      ['a', 'A'],
      ['b', 'B'],
      ['c', 'C'],
    ])
  })
  it('counts the sessions and keeps the mastery state', () => {
    const [a, b] = report()
    expect([a.sessions, a.state]).toEqual([3, MasteryState.Mastered])
    expect([b.sessions, b.state]).toEqual([0, MasteryState.InProgress])
  })
  it('takes the best accuracy and tempo over all sessions', () => {
    const a = report()[0]
    expect(a.bestAccuracy).toBe(0.95)
    expect(a.bestTempoBpm).toBe(90)
  })
  it('takes the latest accuracy from the newest session', () => {
    expect(report()[0].latestAccuracy).toBe(0.9)
  })
  it('compares the find time of the oldest session with the newest', () => {
    const a = report()[0]
    expect(a.firstFindMs).toBe(1500)
    expect(a.latestFindMs).toBe(800)
  })
  it('uses the only session as both first and latest', () => {
    const c = report()[2]
    expect([
      c.bestAccuracy,
      c.latestAccuracy,
      c.firstFindMs,
      c.latestFindMs,
      c.bestTempoBpm,
    ]).toEqual([0.5, 0.5, 400, 400, 50])
  })
  it('reports zeros for an exercise without sessions', () => {
    const b = report()[1]
    expect([
      b.bestAccuracy,
      b.latestAccuracy,
      b.bestTempoBpm,
      b.firstFindMs,
      b.latestFindMs,
    ]).toEqual([0, 0, 0, 0, 0])
  })
  it('is empty without exercises', () => {
    expect(
      buildProgressReport(
        [],
        () => [],
        () => MasteryState.Locked,
      ),
    ).toEqual([])
  })
})

describe('formatReportRow', () => {
  const row = (): ExerciseReport => ({
    exerciseId: 'a',
    title: 'Scale',
    state: MasteryState.InProgress,
    sessions: 3,
    bestAccuracy: 0.906,
    latestAccuracy: 0.904,
    bestTempoBpm: 80,
    firstFindMs: 1500.4,
    latestFindMs: 800.6,
  })

  it('writes every figure of the row in one line', () => {
    expect(formatReportRow(row(), (key) => key)).toBe(
      'Scale: state.inProgress · 3 progress.attempts · progress.best 91%, progress.latest 90% · ' +
        'progress.find 1500→801 progress.ms · 80 progress.bpm',
    )
  })
  it('uses the translated labels', () => {
    expect(formatReportRow(row(), (key) => key.toUpperCase())).toContain('STATE.INPROGRESS')
  })
})
