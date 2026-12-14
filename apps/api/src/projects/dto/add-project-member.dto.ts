import { BadRequestException } from '@nestjs/common'

export interface AddProjectMemberDto {
    userId: string
}

export function parseAddProjectMemberDto(
    body: unknown,
): AddProjectMemberDto {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        throw new BadRequestException('Invalid request body')
    }

    const data = body as Record<string, unknown>

    const unknownKeys = Object.keys(data).filter(
        (key) => key !== 'userId',
    )

    if (unknownKeys.length > 0) {
        throw new BadRequestException('Unknown fields in request body')
    }

    if (typeof data.userId !== 'string' || !data.userId.trim()) {
        throw new BadRequestException('userId is required')
    }

    return {
        userId: data.userId.trim(),
    }
}