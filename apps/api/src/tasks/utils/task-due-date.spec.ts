import { BadRequestException } from '@nestjs/common'

import { parseTaskDueDate } from './task-due-date.js'

describe('parseTaskDueDate', () => {
    describe('when the value is valid', () => {
        it('should return a valid date', () => {
            expect(parseTaskDueDate('2026-12-29')).toBe('2026-12-29')
        })

        it('should return null when the value is null', () => {
            expect(parseTaskDueDate(null)).toBeNull()
        })

        it('should accept leap year dates', () => {
            expect(parseTaskDueDate('2024-02-29')).toBe('2024-02-29')
        })

        it('should accept dates at the beginning and end of the year', () => {
            expect(parseTaskDueDate('2026-01-01')).toBe('2026-01-01')
            expect(parseTaskDueDate('2026-12-31')).toBe('2026-12-31')
        })
    })

    describe('when the value is invalid', () => {
        it.each([
            undefined,
            123,
            true,
            {},
            [],
            '',
            '2026-1-01',
            '2026-01-1',
            '29-12-2026',
            '2026/12/29',
            '2026-12-29T00:00:00.000Z',
            '0000-01-01',
            '2026-02-29',
            '2026-13-01',
            '2026-00-10',
            '2026-04-31',
        ])('should throw BadRequestException for %s', value => {
            expect(() => parseTaskDueDate(value)).toThrow(BadRequestException)
        })
    })
})