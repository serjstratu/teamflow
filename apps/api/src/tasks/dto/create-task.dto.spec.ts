import { BadRequestException } from '@nestjs/common'
import { describe, expect, it } from 'vitest'

import { parseCreateTaskDto } from './create-task.dto.js'

describe('parseCreateTaskDto', () => {
  it('accepts an optional calendar due date', () => {
    expect(parseCreateTaskDto({ title: 'Prepare release', dueDate: '2028-02-29' }))
      .toMatchObject({ dueDate: '2028-02-29' })
  })

  it.each(['2027-02-29', '2026-13-01', '2026-12-01T00:00:00Z', '', 123])(
    'rejects an invalid due date: %s', (dueDate) => {
      expect(() => parseCreateTaskDto({ title: 'Prepare release', dueDate })).toThrow(BadRequestException)
    },
  )

  it('trims valid fields and defaults priority to NOT_URGENT', () => {
    expect(
      parseCreateTaskDto({
        title: '  Prepare release  ',
        description: '  Check release notes  ',
      }),
    ).toEqual({
      title: 'Prepare release',
      description: 'Check release notes',
      priority: 'NOT_URGENT',
      assignees: [],
      mainAssigneeId: null,
    })
  })

  it.each(['URGENT', 'IMPORTANT', 'NOT_URGENT'] as const)(
    'accepts priority %s',
    (priority) => {
      expect(
        parseCreateTaskDto({ title: 'Prepare release', priority }),
      ).toEqual({
        title: 'Prepare release',
        description: undefined,
        priority,
        assignees: [],
        mainAssigneeId: null,
      })
    },
  )

  it('accepts the maximum title and description lengths', () => {
    expect(
      parseCreateTaskDto({
        title: 'a'.repeat(200),
        description: 'a'.repeat(5000),
      }),
    ).toEqual({
      title: 'a'.repeat(200),
      description: 'a'.repeat(5000),
      priority: 'NOT_URGENT',
      assignees: [],
      mainAssigneeId: null,
    })
  })


  it('accepts multiple assignees and a main assignee', () => {
    expect(
        parseCreateTaskDto({
          title: 'Prepare release',
          assignees: ['user-1', 'user-2'],
          mainAssigneeId: 'user-1',
        }),
    ).toMatchObject({
      assignees: ['user-1', 'user-2'],
      mainAssigneeId: 'user-1',
    })
  })

  it('allows creating a task without assignees', () => {
    expect(
        parseCreateTaskDto({ title: 'Prepare release' }),
    ).toMatchObject({
      assignees: [],
      mainAssigneeId: null,
    })
  })

  it('allows creating a task without a main assignee', () => {
    expect(
        parseCreateTaskDto({
          title: 'Prepare release',
          assignees: ['user-1', 'user-2'],
        }),
    ).toMatchObject({
      assignees: ['user-1', 'user-2'],
      mainAssigneeId: null,
    })
  })

  it('rejects duplicate assignees', () => {
    expect(() =>
        parseCreateTaskDto({
          title: 'Prepare release',
          assignees: ['user-1', 'user-1'],
        }),
    ).toThrow(BadRequestException)
  })

  it('rejects a main assignee not included in assignees', () => {
    expect(() =>
        parseCreateTaskDto({
          title: 'Prepare release',
          assignees: ['user-1'],
          mainAssigneeId: 'user-2',
        }),
    ).toThrow(BadRequestException)
  })

  it('rejects invalid assignees', () => {
    expect(() =>
        parseCreateTaskDto({
          title: 'Prepare release',
          assignees: ['user-1', null],
        }),
    ).toThrow(BadRequestException)
  })

  it('rejects a non-array assignees value', () => {
    expect(() =>
        parseCreateTaskDto({
          title: 'Prepare release',
          assignees: 'user-1',
        }),
    ).toThrow(BadRequestException)
  })

  it.each([null, undefined, [], 'task', 42])(
    'rejects an invalid request body: %s',
    (body) => {
      expect(() => parseCreateTaskDto(body)).toThrow(BadRequestException)
    },
  )

  it('rejects unknown fields', () => {
    expect(() =>
      parseCreateTaskDto({ title: 'Prepare release', status: 'DONE' }),
    ).toThrow(BadRequestException)
  })

  it.each([undefined, null, 123, '   ', 'a'.repeat(201)])(
    'rejects an invalid task title: %s',
    (title) => {
      expect(() => parseCreateTaskDto({ title })).toThrow(BadRequestException)
    },
  )

  it.each([null, 123, 'a'.repeat(5001)])(
    'rejects an invalid description: %s',
    (description) => {
      expect(() =>
        parseCreateTaskDto({ title: 'Prepare release', description }),
      ).toThrow(BadRequestException)
    },
  )

  it.each(['NORMAL', '', 123, false])(
    'rejects invalid priority: %s',
    (priority) => {
      expect(() =>
        parseCreateTaskDto({ title: 'Prepare release', priority }),
      ).toThrow(BadRequestException)
    },
  )

    it('accepts multiple label IDs', () => {
        expect(
            parseCreateTaskDto({
                title: 'Prepare release',
                labelIds: ['label-1', 'label-2'],
            }),
        ).toMatchObject({
            labelIds: ['label-1', 'label-2'],
        })
    })

    it('allows creating a task without labels', () => {
        expect(
            parseCreateTaskDto({
                title: 'Prepare release',
                labelIds: [],
            }),
        ).toMatchObject({
            labelIds: [],
        })
    })

    it('rejects duplicate label IDs', () => {
        expect(() =>
            parseCreateTaskDto({
                title: 'Prepare release',
                labelIds: ['label-1', 'label-1'],
            }),
        ).toThrow(BadRequestException)
    })

    it.each([null, 'label-1', 123, [null], [''], ['   ']])(
        'rejects invalid label IDs: %s',
        labelIds => {
            expect(() =>
                parseCreateTaskDto({
                    title: 'Prepare release',
                    labelIds,
                }),
            ).toThrow(BadRequestException)
        },
    )
})
