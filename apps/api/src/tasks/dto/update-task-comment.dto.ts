import { BadRequestException } from '@nestjs/common'

export interface UpdateTaskCommentDto {
    content: string
}

export function parseUpdateTaskCommentDto(
    body: unknown,
): UpdateTaskCommentDto {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        throw new BadRequestException('A comment object is required')
    }

    const candidate = body as Record<string, unknown>

    if (Object.keys(candidate).some(key => key !== 'content')) {
        throw new BadRequestException('Invalid comment fields')
    }

    const content =
        typeof candidate.content === 'string'
            ? candidate.content.trim()
            : ''

    if (!content || content.length > 5000) {
        throw new BadRequestException(
            'Comment content is required (maximum 5000 characters)',
        )
    }

    return { content }
}