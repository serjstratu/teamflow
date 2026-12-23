import { BadRequestException } from '@nestjs/common'
import { describe, expect, it } from 'vitest'

import { parseUpdateWorkspaceLabelDto } from './update-workspace-label.dto.js'

describe('parseUpdateWorkspaceLabelDto', () => {
    it('should parse all valid fields', () => {
        const result = parseUpdateWorkspaceLabelDto({
            name: '  Feature  ',
            color: '#3b82f6',
            category: 'TYPE',
        })

        expect(result).toEqual({
            name: 'Feature',
            color: '#3B82F6',
            category: 'TYPE',
        })
    })

    it('should allow updating only name', () => {
        expect(
            parseUpdateWorkspaceLabelDto({ name: 'Improvement' }),
        ).toEqual({ name: 'Improvement' })
    })

    it('should allow updating only color', () => {
        expect(
            parseUpdateWorkspaceLabelDto({ color: '#123456' }),
        ).toEqual({ color: '#123456' })
    })

    it('should allow updating only category', () => {
        expect(
            parseUpdateWorkspaceLabelDto({ category: 'AREA' }),
        ).toEqual({ category: 'AREA' })
    })

    it('should reject null or non-object body', () => {
        for (const body of [null, undefined, 'Bug', 123, []]) {
            expect(() => parseUpdateWorkspaceLabelDto(body))
                .toThrow(BadRequestException)
        }
    })

    it('should reject empty object', () => {
        expect(() => parseUpdateWorkspaceLabelDto({}))
            .toThrow(BadRequestException)
    })

    it('should reject unknown properties', () => {
        expect(() =>
            parseUpdateWorkspaceLabelDto({
                name: 'Bug',
                workspaceId: '123',
            }),
        ).toThrow(BadRequestException)
    })

    it('should reject empty name', () => {
        expect(() =>
            parseUpdateWorkspaceLabelDto({ name: '   ' }),
        ).toThrow(BadRequestException)
    })

    it('should reject name longer than 50 characters', () => {
        expect(() =>
            parseUpdateWorkspaceLabelDto({ name: 'a'.repeat(51) }),
        ).toThrow(BadRequestException)
    })

    it('should reject invalid color', () => {
        for (const color of ['red', '#FFF', '#GGGGGG', 'EF4444', '']) {
            expect(() =>
                parseUpdateWorkspaceLabelDto({ color }),
            ).toThrow(BadRequestException)
        }
    })

    it('should reject invalid category', () => {
        expect(() =>
            parseUpdateWorkspaceLabelDto({ category: 'INVALID' }),
        ).toThrow(BadRequestException)
    })

    it('should reject non-string name', () => {
        expect(() =>
            parseUpdateWorkspaceLabelDto({ name: 123 }),
        ).toThrow(BadRequestException)
    })
})
