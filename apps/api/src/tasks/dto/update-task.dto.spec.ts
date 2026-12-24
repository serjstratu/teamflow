import { BadRequestException } from '@nestjs/common'
import { describe, expect, it } from 'vitest'

import { parseUpdateTaskDto } from './update-task.dto.js'

describe('parseUpdateTaskDto', () => {
  it('sets and clears the due date', () => {
    expect(parseUpdateTaskDto({ dueDate: '2026-12-31' })).toEqual({ dueDate: '2026-12-31' })
    expect(parseUpdateTaskDto({ dueDate: null })).toEqual({ dueDate: null })
  })

  it('rejects an invalid due date', () => {
    expect(() => parseUpdateTaskDto({ dueDate: '2026-02-30' })).toThrow(BadRequestException)
  })

  it('trims valid title and description fields', () => {
    expect(
      parseUpdateTaskDto({
        title: '  Prepare release  ',
        description: '  Check release notes  ',
      }),
    ).toEqual({
      title: 'Prepare release',
      description: 'Check release notes',
    })
  })

  it.each(['TODO', 'IN_PROGRESS', 'DONE'] as const)(
    'allows updating only status to %s',
    (status) => {
      expect(parseUpdateTaskDto({ status })).toEqual({ status })
    },
  )

  it.each(['URGENT', 'IMPORTANT', 'NOT_URGENT'] as const)(
    'allows updating only priority to %s',
    (priority) => {
      expect(parseUpdateTaskDto({ priority })).toEqual({ priority })
    },
  )

  it('allows clearing the description with null', () => {
    expect(parseUpdateTaskDto({ description: null })).toEqual({
      description: null,
    })
  })

  it('accepts the maximum title and description lengths', () => {
    expect(
      parseUpdateTaskDto({
        title: 'a'.repeat(200),
        description: 'a'.repeat(5000),
      }),
    ).toEqual({
      title: 'a'.repeat(200),
      description: 'a'.repeat(5000),
    })
  })

  it('allows updating multiple assignees', () => {
    expect(
        parseUpdateTaskDto({
          assignees: ['user-1', 'user-2'],
        }),
    ).toEqual({
      assignees: ['user-1', 'user-2'],
    })
  })

  it('allows removing all assignees', () => {
    expect(
        parseUpdateTaskDto({
          assignees: [],
        }),
    ).toEqual({
      assignees: [],
    })
  })

  it('allows changing only the main assignee', () => {
    expect(
        parseUpdateTaskDto({
          mainAssigneeId: 'user-2',
        }),
    ).toEqual({
      mainAssigneeId: 'user-2',
    })
  })

  it('allows removing the main assignee', () => {
    expect(
        parseUpdateTaskDto({
          mainAssigneeId: null,
        }),
    ).toEqual({
      mainAssigneeId: null,
    })
  })

  it('allows updating assignees without specifying a main assignee', () => {
    expect(
        parseUpdateTaskDto({
          assignees: ['user-1', 'user-2'],
        }),
    ).toEqual({
      assignees: ['user-1', 'user-2'],
    })
  })

  it('rejects duplicate assignees', () => {
    expect(() =>
        parseUpdateTaskDto({
          assignees: ['user-1', 'user-1'],
        }),
    ).toThrow(BadRequestException)
  })

  it('rejects a main assignee not included in the provided assignees', () => {
    expect(() =>
        parseUpdateTaskDto({
          assignees: ['user-1'],
          mainAssigneeId: 'user-2',
        }),
    ).toThrow(BadRequestException)
  })

  it('rejects invalid assignee IDs', () => {
    expect(() =>
        parseUpdateTaskDto({
          assignees: ['user-1', null],
        }),
    ).toThrow(BadRequestException)
  })

  it('rejects a non-array assignees value', () => {
    expect(() =>
        parseUpdateTaskDto({
          assignees: 'user-1',
        }),
    ).toThrow(BadRequestException)
  })

  it('rejects an empty update', () => {
    expect(() => parseUpdateTaskDto({})).toThrow(BadRequestException)
  })

  it.each([null, undefined, [], 'task', 42])(
    'rejects an invalid request body: %s',
    (body) => {
      expect(() => parseUpdateTaskDto(body)).toThrow(BadRequestException)
    },
  )

  it('rejects unknown fields', () => {
    expect(() => parseUpdateTaskDto({ visibility: 'RESTRICTED' })).toThrow(
      BadRequestException,
    )
  })

  it.each([undefined, null, 123, '   ', 'a'.repeat(201)])(
    'rejects an invalid title: %s',
    (title) => {
      expect(() => parseUpdateTaskDto({ title })).toThrow(BadRequestException)
    },
  )

  it.each([123, 'a'.repeat(5001)])(
    'rejects an invalid description: %s',
    (description) => {
      expect(() => parseUpdateTaskDto({ description })).toThrow(
        BadRequestException,
      )
    },
  )

  it.each(['BLOCKED', '', 123, false])(
    'rejects invalid status: %s',
    (status) => {
      expect(() => parseUpdateTaskDto({ status })).toThrow(BadRequestException)
    },
  )

  it.each(['NORMAL', '', 123, false])(
    'rejects invalid priority: %s',
    (priority) => {
      expect(() => parseUpdateTaskDto({ priority })).toThrow(
        BadRequestException,
      )
    },
  )

    it('allows replacing task labels', () => {
        expect(
            parseUpdateTaskDto({
                labelIds: ['label-1', 'label-2'],
            }),
        ).toEqual({
            labelIds: ['label-1', 'label-2'],
        })
    })

    it('allows removing all task labels', () => {
        expect(
            parseUpdateTaskDto({
                labelIds: [],
            }),
        ).toEqual({
            labelIds: [],
        })
    })

    it('rejects duplicate label IDs', () => {
        expect(() =>
            parseUpdateTaskDto({
                labelIds: ['label-1', 'label-1'],
            }),
        ).toThrow(BadRequestException)
    })

    it.each([null, 'label-1', 123, [null], [''], ['   ']])(
        'rejects invalid label IDs: %s',
        labelIds => {
            expect(() =>
                parseUpdateTaskDto({ labelIds }),
            ).toThrow(BadRequestException)
        },
    )
})
