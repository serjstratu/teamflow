import { BadRequestException } from '@nestjs/common'
import { describe, expect, it } from 'vitest'

import { parseCreateProjectDto } from './create-project.dto.js'

describe('parseCreateProjectDto', () => {
  it('trims valid fields and defaults visibility to WORKSPACE', () => {
    expect(
      parseCreateProjectDto({
        name: '  TeamFlow  ',
        description: '  Project description  ',
      }),
    ).toEqual({
      name: 'TeamFlow',
      description: 'Project description',
      visibility: 'WORKSPACE',
    })
  })

  it('accepts RESTRICTED visibility', () => {
    expect(
      parseCreateProjectDto({
        name: 'Private project',
        visibility: 'RESTRICTED',
      }),
    ).toEqual({
      name: 'Private project',
      description: undefined,
      visibility: 'RESTRICTED',
    })
  })

  it('allows omitting the description', () => {
    expect(parseCreateProjectDto({ name: 'Project' })).toEqual({
      name: 'Project',
      description: undefined,
      visibility: 'WORKSPACE',
    })
  })

  it('accepts the maximum name and description lengths', () => {
    expect(
      parseCreateProjectDto({
        name: 'a'.repeat(100),
        description: 'a'.repeat(1000),
      }),
    ).toEqual({
      name: 'a'.repeat(100),
      description: 'a'.repeat(1000),
      visibility: 'WORKSPACE',
    })
  })

  it.each([null, undefined, [], 'project', 42])(
    'rejects an invalid request body: %s',
    (body) => {
      expect(() => parseCreateProjectDto(body)).toThrow(BadRequestException)
    },
  )

  it('rejects unknown fields', () => {
    expect(() =>
      parseCreateProjectDto({ name: 'Project', status: 'ACTIVE' }),
    ).toThrow(BadRequestException)
  })

  it.each([undefined, null, 123, '   ', 'a'.repeat(101)])(
    'rejects an invalid project name: %s',
    (name) => {
      expect(() => parseCreateProjectDto({ name })).toThrow(BadRequestException)
    },
  )

  it.each([null, 123, 'a'.repeat(1001)])(
    'rejects an invalid description: %s',
    (description) => {
      expect(() =>
        parseCreateProjectDto({ name: 'Project', description }),
      ).toThrow(BadRequestException)
    },
  )

  it.each(['PRIVATE', '', 123, false])(
    'rejects invalid visibility: %s',
    (visibility) => {
      expect(() =>
        parseCreateProjectDto({ name: 'Project', visibility }),
      ).toThrow(BadRequestException)
    },
  )
})
