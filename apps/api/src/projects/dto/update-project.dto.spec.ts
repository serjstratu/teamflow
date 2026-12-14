import { BadRequestException } from '@nestjs/common'
import { describe, expect, it } from 'vitest'

import { parseUpdateProjectDto } from './update-project.dto.js'

describe('parseUpdateProjectDto', () => {
    it('should parse and trim valid fields', () => {
        expect(
            parseUpdateProjectDto({
                name: '  TeamFlow  ',
                description: '  Project description  ',
            }),
        ).toEqual({
            name: 'TeamFlow',
            description: 'Project description',
        })
    })

    it('should allow updating only status', () => {
        expect(
            parseUpdateProjectDto({ status: 'COMPLETED' }),
        ).toEqual({
            status: 'COMPLETED',
        })
    })

    it('should allow clearing description with null', () => {
        expect(
            parseUpdateProjectDto({ description: null }),
        ).toEqual({
            description: null,
        })
    })

    it('should reject an empty object', () => {
        expect(() => parseUpdateProjectDto({})).toThrow(
            BadRequestException,
        )
    })

    it('should reject an invalid body', () => {
        expect(() => parseUpdateProjectDto(null)).toThrow(
            BadRequestException,
        )
    })

    it('should reject unknown fields', () => {
        expect(() =>
            parseUpdateProjectDto({ visibility: 'RESTRICTED' }),
        ).toThrow(BadRequestException)
    })

    it('should reject an empty name', () => {
        expect(() => parseUpdateProjectDto({ name: '  ' })).toThrow(
            BadRequestException,
        )
    })

    it('should reject a name longer than 100 characters', () => {
        expect(() =>
            parseUpdateProjectDto({ name: 'a'.repeat(101) }),
        ).toThrow(BadRequestException)
    })

    it('should reject an invalid description', () => {
        expect(() =>
            parseUpdateProjectDto({ description: 123 }),
        ).toThrow(BadRequestException)
    })

    it('should reject a description longer than 1000 characters', () => {
        expect(() =>
            parseUpdateProjectDto({ description: 'a'.repeat(1001) }),
        ).toThrow(BadRequestException)
    })

    it('should reject an invalid status', () => {
        expect(() =>
            parseUpdateProjectDto({ status: 'DELETED' }),
        ).toThrow(BadRequestException)
    })
})