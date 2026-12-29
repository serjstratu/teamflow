import { BadRequestException } from '@nestjs/common'
import { parseTaskDueDate } from '../utils/task-due-date.js'
import { parseTaskLabelIds } from '../utils/task-label-ids.js'

export interface CreateTaskDto {
    title: string
    description?: string
    priority: 'URGENT' | 'IMPORTANT' | 'NOT_URGENT'
    assignees: string[]
    mainAssigneeId: string | null
    dueDate?: string | null
    labelIds?: string[]
}

export function parseCreateTaskDto(body: unknown): CreateTaskDto {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        throw new BadRequestException('A task object is required')
    }

    const candidate = body as Record<string, unknown>

    if (
        Object.keys(candidate).some(
            key =>
                ![
                    'title',
                    'description',
                    'priority',
                    'assignees',
                    'mainAssigneeId',
                    'dueDate',
                    'labelIds',
                ].includes(key),
        )
    ) {
        throw new BadRequestException('Invalid task fields')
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

    const assignees = parseAssignees(candidate.assignees)
    const mainAssigneeId = parseMainAssigneeId(
        candidate.mainAssigneeId,
        assignees,
    )

    return {
        title,
        description,
        priority,
        assignees,
        mainAssigneeId,
        ...('dueDate' in candidate ? { dueDate: parseTaskDueDate(candidate.dueDate) } : {}),
        ...('labelIds' in candidate
            ? { labelIds: parseTaskLabelIds(candidate.labelIds) }
            : {}),
    }
}

function parseAssignees(value: unknown): string[] {
    if (value === undefined) return []

    if (!Array.isArray(value)) {
        throw new BadRequestException('Assignees must be an array')
    }

    if (
        value.some(
            id => typeof id !== 'string' || id.trim().length === 0,
        )
    ) {
        throw new BadRequestException('Invalid assignee ID')
    }

    const assignees = value.map(id => (id as string).trim())

    if (new Set(assignees).size !== assignees.length) {
        throw new BadRequestException('Duplicate assignees are not allowed')
    }

    return assignees
}

function parseMainAssigneeId(
    value: unknown,
    assignees: string[],
): string | null {
    if (value === undefined || value === null) return null

    if (typeof value !== 'string' || !assignees.includes(value.trim())) {
        throw new BadRequestException(
            'Main assignee must be included in assignees',
        )
    }

    return value.trim()
}
