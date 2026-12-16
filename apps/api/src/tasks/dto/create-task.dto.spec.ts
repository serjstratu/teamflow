import { BadRequestException } from '@nestjs/common'
import { describe, expect, it } from 'vitest'

import { parseCreateTaskDto } from './create-task.dto.js'

describe('parseCreateTaskDto', () => {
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
    })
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
})
