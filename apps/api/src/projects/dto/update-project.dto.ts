import { BadRequestException } from '@nestjs/common'

export interface UpdateProjectDto {
    name?: string
    description?: string | null
    status?: 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'ARCHIVED'
}

export function parseUpdateProjectDto(body: unknown): UpdateProjectDto {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        throw new BadRequestException('A project object is required')
    }

    const candidate = body as Record<string, unknown>

    if (
        Object.keys(candidate).some(
            key => !['name', 'description', 'status'].includes(key),
        )
    ) {
        throw new BadRequestException(
            'Only name, description, and status are allowed',
        )
    }

    const result: UpdateProjectDto = {}

    if ('name' in candidate) {
        const name =
            typeof candidate.name === 'string' ? candidate.name.trim() : ''

        if (!name || name.length > 100) {
            throw new BadRequestException(
                'Project name is required (maximum 100 characters)',
            )
        }

        result.name = name
    }

    if ('description' in candidate) {
        if (candidate.description === null) {
            result.description = null
        } else if (
            typeof candidate.description === 'string' &&
            candidate.description.trim().length <= 1000
        ) {
            result.description = candidate.description.trim()
        } else {
            throw new BadRequestException(
                'Description must be a string or null (maximum 1000 characters)',
            )
        }
    }

    if ('status' in candidate) {
        const statuses = ['ACTIVE', 'ON_HOLD', 'COMPLETED', 'ARCHIVED']

        if (
            typeof candidate.status !== 'string' ||
            !statuses.includes(candidate.status)
        ) {
            throw new BadRequestException('Invalid project status')
        }

        result.status = candidate.status as UpdateProjectDto['status']
    }

    if (Object.keys(result).length === 0) {
        throw new BadRequestException('At least one field must be provided')
    }

    return result
}