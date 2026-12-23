import { BadRequestException } from '@nestjs/common'
import { describe, expect, it } from 'vitest'

import { parseCreateWorkspaceLabelDto } from './create-workspace-label.dto.js'

describe('parseCreateWorkspaceLabelDto', () => {
    it('should parse a valid label', () => {
        const result = parseCreateWorkspaceLabelDto({
            name: 'Bug',
            color: '#ef4444',
            category: 'TYPE',
        })

        expect(result).toEqual({
            name: 'Bug',
            color: '#EF4444',
            category: 'TYPE',
        })
    })

    it('should trim the label name', () => {
        const result = parseCreateWorkspaceLabelDto({
            name: '  Frontend  ',
            color: '#3B82F6',
            category: 'AREA',
        })

        expect(result.name).toBe('Frontend')
    })

    it.each(['TYPE', 'AREA', 'DISCIPLINE'] as const)(
        'should accept category %s',
        (category) => {
            const result = parseCreateWorkspaceLabelDto({
                name: 'Test',
                color: '#123456',
                category,
            })

            expect(result.category).toBe(category)
        },
    )

    it('should reject null or non-object body', () => {
        for (const body of [null, undefined, 'Bug', 123, []]) {
            expect(() => parseCreateWorkspaceLabelDto(body))
                .toThrow(BadRequestException)
        }
    })

    it('should reject unknown properties', () => {
        expect(() =>
            parseCreateWorkspaceLabelDto({
                name: 'Bug',
                color: '#EF4444',
                category: 'TYPE',
                workspaceId: '123',
            }),
        ).toThrow(BadRequestException)
    })

    it('should reject empty name', () => {
        expect(() =>
            parseCreateWorkspaceLabelDto({
                name: '   ',
                color: '#EF4444',
                category: 'TYPE',
            }),
        ).toThrow(BadRequestException)
    })

    it('should reject name longer than 50 characters', () => {
        expect(() =>
            parseCreateWorkspaceLabelDto({
                name: 'a'.repeat(51),
                color: '#EF4444',
                category: 'TYPE',
            }),
        ).toThrow(BadRequestException)
    })

    it('should reject invalid color', () => {
        for (const color of ['red', '#FFF', '#GGGGGG', 'EF4444', '']) {
            expect(() =>
                parseCreateWorkspaceLabelDto({
                    name: 'Bug',
                    color,
                    category: 'TYPE',
                }),
            ).toThrow(BadRequestException)
        }
    })

    it('should reject invalid category', () => {
        expect(() =>
            parseCreateWorkspaceLabelDto({
                name: 'Bug',
                color: '#EF4444',
                category: 'INVALID',
            }),
        ).toThrow(BadRequestException)
    })

    it('should reject missing required fields', () => {
        expect(() =>
            parseCreateWorkspaceLabelDto({
                name: 'Bug',
            }),
        ).toThrow(BadRequestException)
    })
})
