import { BadRequestException } from '@nestjs/common'

export function parseTaskDueDate(value: unknown): string | null {
    if (value === null) return null
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) {
        throw new BadRequestException('Due date must be a valid date in YYYY-MM-DD format or null')
    }
    const date = new Date(`${value}T00:00:00.000Z`)
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
        throw new BadRequestException('Due date must be a valid date in YYYY-MM-DD format or null')
    }
    return value
}
