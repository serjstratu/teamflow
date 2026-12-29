import { BadRequestException } from '@nestjs/common'
import { parseTaskDueDate } from '../utils/task-due-date.js'
import { parseTaskLabelIds } from '../utils/task-label-ids.js'

export interface UpdateTaskDto {
    title?: string
    description?: string | null
    status?: 'TODO' | 'IN_PROGRESS' | 'DONE'
    priority?: 'URGENT' | 'IMPORTANT' | 'NOT_URGENT'
    assignees?: string[]
    mainAssigneeId?: string | null
    dueDate?: string | null
    labelIds?: string[]
}

export function parseUpdateTaskDto(body: unknown): UpdateTaskDto {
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
                    'status',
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

    const result: UpdateTaskDto = {}

    if ('dueDate' in candidate) {
        result.dueDate = parseTaskDueDate(candidate.dueDate)
    }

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

    if ('assignees' in candidate) {
        result.assignees = parseAssignees(candidate.assignees)
    }

    if ('mainAssigneeId' in candidate) {
        if (
            candidate.mainAssigneeId !== null &&
            typeof candidate.mainAssigneeId !== 'string'
        ) {
            throw new BadRequestException('Invalid main assignee ID')
        }

        result.mainAssigneeId =
            typeof candidate.mainAssigneeId === 'string'
                ? candidate.mainAssigneeId.trim()
                : null
    }

    if ('labelIds' in candidate) {
        result.labelIds = parseTaskLabelIds(candidate.labelIds)
    }

    if (
        result.mainAssigneeId &&
        result.assignees &&
        !result.assignees.includes(result.mainAssigneeId)
    ) {
        throw new BadRequestException(
            'Main assignee must be included in assignees',
        )
    }

    if (
        result.mainAssigneeId &&
        !result.assignees
    ) {
        // Main assignee changes without replacing the assignee list.
        // Service will verify that the user is already assigned.
    }

    if (Object.keys(result).length === 0) {
        throw new BadRequestException('At least one field must be provided')
    }

    return result
}

function parseAssignees(value: unknown): string[] {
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
