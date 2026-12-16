import { BadRequestException } from '@nestjs/common'

export interface UpdateTaskDto {
    title?: string
    description?: string | null
    status?: 'TODO' | 'IN_PROGRESS' | 'DONE'
    priority?: 'URGENT' | 'IMPORTANT' | 'NOT_URGENT'
}

export function parseUpdateTaskDto(body: unknown): UpdateTaskDto {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        throw new BadRequestException('A task object is required')
    }

    const candidate = body as Record<string, unknown>

    if (
        Object.keys(candidate).some(
            key =>
                !['title', 'description', 'status', 'priority'].includes(key),
        )
    ) {
        throw new BadRequestException(
            'Only title, description, status, and priority are allowed',
        )
    }

    const result: UpdateTaskDto = {}

    if ('title' in candidate) {
        const title =
            typeof candidate.title === 'string' ? candidate.title.trim() : ''

        if (!title || title.length > 200) {
            throw new BadRequestException(
                'Task title is required (maximum 200 characters)',
            )
        }

        result.title = title
    }

    if ('description' in candidate) {
        if (candidate.description === null) {
            result.description = null
        } else if (
            typeof candidate.description === 'string' &&
            candidate.description.trim().length <= 5000
        ) {
            result.description = candidate.description.trim()
        } else {
            throw new BadRequestException(
                'Description must be a string or null (maximum 5000 characters)',
            )
        }
    }

    if ('status' in candidate) {
        const statuses = ['TODO', 'IN_PROGRESS', 'DONE']

        if (
            typeof candidate.status !== 'string' ||
            !statuses.includes(candidate.status)
        ) {
            throw new BadRequestException('Invalid task status')
        }

        result.status = candidate.status as UpdateTaskDto['status']
    }

    if ('priority' in candidate) {
        const priorities = ['URGENT', 'IMPORTANT', 'NOT_URGENT']

        if (
            typeof candidate.priority !== 'string' ||
            !priorities.includes(candidate.priority)
        ) {
            throw new BadRequestException('Invalid task priority')
        }

        result.priority = candidate.priority as UpdateTaskDto['priority']
    }

    if (Object.keys(result).length === 0) {
        throw new BadRequestException('At least one field must be provided')
    }

    return result
}
