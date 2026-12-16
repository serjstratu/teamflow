import { BadRequestException } from '@nestjs/common'
import { describe, expect, it } from 'vitest'

import { parseUpdateTaskDto } from './update-task.dto.js'

describe('parseUpdateTaskDto', () => {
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
})
