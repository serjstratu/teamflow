import { BadRequestException } from '@nestjs/common'

export interface CreateTaskDto {
    title: string
    description?: string
    priority: 'URGENT' | 'IMPORTANT' | 'NOT_URGENT'
}

export function parseCreateTaskDto(body: unknown): CreateTaskDto {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        throw new BadRequestException('A task object is required')
    }

    const candidate = body as Record<string, unknown>

    if (
        Object.keys(candidate).some(
            key => !['title', 'description', 'priority'].includes(key),
        )
    ) {
        throw new BadRequestException(
            'Only title, description, and priority are allowed',
        )
    }

    const title =
        typeof candidate.title === 'string' ? candidate.title.trim() : ''

    if (!title || title.length > 200) {
        throw new BadRequestException(
            'Task title is required (maximum 200 characters)',
        )
    }

    let description: string | undefined

    if (candidate.description !== undefined) {
        if (
            typeof candidate.description !== 'string' ||
            candidate.description.trim().length > 5000
        ) {
            throw new BadRequestException(
                'Description must be a string (maximum 5000 characters)',
            )
        }

        description = candidate.description.trim()
    }

    const priority = candidate.priority ?? 'NOT_URGENT'

    if (
        priority !== 'URGENT' &&
        priority !== 'IMPORTANT' &&
        priority !== 'NOT_URGENT'
    ) {
        throw new BadRequestException('Invalid task priority')
    }

    return {
        title,
        description,
        priority,
    }
}
