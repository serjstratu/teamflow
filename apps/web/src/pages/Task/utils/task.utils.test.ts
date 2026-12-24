import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { anna, makeTask } from '../test/task.fixtures.ts'
import { formatDate, isOverdue, personName } from './task.utils.ts'

describe('task utils', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 5, 15, 12))
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('uses the full name and falls back to the username', () => {
    expect(personName(anna)).toBe('Anna Lee')
    expect(personName({ ...anna, firstName: '', lastName: '' })).toBe('anna')
  })

  it('formats the calendar date without shifting it', () => {
    expect(formatDate('2026-12-31T00:00:00.000Z')).toBe('Dec 31, 2026')
  })

  it.each([
    ['yesterday', { dueDate: '2026-06-14T00:00:00.000Z' }, true],
    ['today', { dueDate: '2026-06-15T00:00:00.000Z' }, false],
    ['no due date', { dueDate: null }, false],
    ['a finished task', { dueDate: '2026-06-14T00:00:00.000Z', status: 'DONE' as const }, false],
  ])('checks whether a task is overdue: %s', (_name, overrides, expected) => {
    expect(isOverdue(makeTask(overrides))).toBe(expected)
  })
})
