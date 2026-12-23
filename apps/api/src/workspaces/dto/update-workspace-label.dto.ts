import { BadRequestException } from '@nestjs/common'

import type {
    WorkspaceLabelCategory,
} from './create-workspace-label.dto.js'

export interface UpdateWorkspaceLabelDto {
    name?: string
    color?: string
    category?: WorkspaceLabelCategory
}

export function parseUpdateWorkspaceLabelDto(
    body: unknown,
): UpdateWorkspaceLabelDto {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        throw new BadRequestException('A label object is required')
    }

    const candidate = body as Record<string, unknown>
    const allowedKeys = ['name', 'color', 'category']

    if (Object.keys(candidate).some((key) => !allowedKeys.includes(key))) {
        throw new BadRequestException(
            'Only name, color, and category are allowed',
        )
    }

    if (Object.keys(candidate).length === 0) {
        throw new BadRequestException('At least one field must be provided')
    }

    const result: UpdateWorkspaceLabelDto = {}

    if ('name' in candidate) {
        if (typeof candidate.name !== 'string') {
            throw new BadRequestException('Name must be a string')
        }

        const name = candidate.name.trim()

        if (!name || name.length > 50) {
            throw new BadRequestException(
                'Label name is required (maximum 50 characters)',
            )
        }

        result.name = name
    }

    if ('color' in candidate) {
        if (
            typeof candidate.color !== 'string' ||
            !/^#[0-9A-Fa-f]{6}$/.test(candidate.color.trim())
        ) {
            throw new BadRequestException(
                'Color must be a valid HEX color (e.g. #EF4444)',
            )
        }

        result.color = candidate.color.trim().toUpperCase()
    }

    if ('category' in candidate) {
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

        result.category = category
    }

    return result
}