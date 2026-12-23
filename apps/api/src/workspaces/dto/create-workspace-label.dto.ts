import { BadRequestException } from '@nestjs/common'

export type WorkspaceLabelCategory = 'TYPE' | 'AREA' | 'DISCIPLINE'

export interface CreateWorkspaceLabelDto {
    name: string
    color: string
    category: WorkspaceLabelCategory
}

export function parseCreateWorkspaceLabelDto(
    body: unknown,
): CreateWorkspaceLabelDto {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        throw new BadRequestException('A label object is required')
    }

    const candidate = body as Record<string, unknown>

    if (
        Object.keys(candidate).some(
            (key) => !['name', 'color', 'category'].includes(key),
        )
    ) {
        throw new BadRequestException(
            'Only name, color, and category are allowed',
        )
    }

    const name = typeof candidate.name === 'string'
        ? candidate.name.trim()
        : ''

    if (!name || name.length > 50) {
        throw new BadRequestException(
            'Label name is required (maximum 50 characters)',
        )
    }

    const color = typeof candidate.color === 'string'
        ? candidate.color.trim()
        : ''

    if (!/^#[0-9A-Fa-f]{6}$/.test(color)) {
        throw new BadRequestException(
            'Color must be a valid HEX color (e.g. #EF4444)',
        )
    }

    const category = candidate.category

    if (
        category !== 'TYPE' &&
        category !== 'AREA' &&
        category !== 'DISCIPLINE'
    ) {
        throw new BadRequestException(
            'Category must be TYPE, AREA, or DISCIPLINE',
        )
    }

    return {
        name,
        color: color.toUpperCase(),
        category,
    }
}