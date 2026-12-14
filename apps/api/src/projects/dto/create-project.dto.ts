
import { BadRequestException } from '@nestjs/common'

export interface CreateProjectDto {
    name: string
    description?: string
    visibility: 'WORKSPACE' | 'RESTRICTED'
}

export function parseCreateProjectDto(body: unknown): CreateProjectDto {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        throw new BadRequestException('A project object is required')
    }

    const candidate = body as Record<string, unknown>

    if (
        Object.keys(candidate).some(
            (key) => !['name', 'description', 'visibility'].includes(key),
        )
    ) {
        throw new BadRequestException(
            'Only name, description, and visibility are allowed',
        )
    }

    const name =
        typeof candidate.name === 'string' ? candidate.name.trim() : ''

    if (!name || name.length > 100) {
        throw new BadRequestException(
            'Project name is required (maximum 100 characters)',
        )
    }

    let description: string | undefined

    if (candidate.description !== undefined) {
        if (
            typeof candidate.description !== 'string' ||
            candidate.description.trim().length > 1000
        ) {
            throw new BadRequestException(
                'Description must be a string (maximum 1000 characters)',
            )
        }

        description = candidate.description.trim()
    }

    const visibility = candidate.visibility ?? 'WORKSPACE'

    if (visibility !== 'WORKSPACE' && visibility !== 'RESTRICTED') {
        throw new BadRequestException(
            'Visibility must be WORKSPACE or RESTRICTED',
        )
    }

    return {
        name,
        description,
        visibility,
    }
}
