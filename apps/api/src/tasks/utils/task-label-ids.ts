import { BadRequestException } from '@nestjs/common'

export function parseTaskLabelIds(value: unknown): string[] {
    if (!Array.isArray(value)) {
        throw new BadRequestException('Label IDs must be an array')
    }

    if (value.some(id => typeof id !== 'string' || id.trim().length === 0)) {
        throw new BadRequestException('Invalid label ID')
    }

    const labelIds: string[] = value.map(id => (id as string).trim())

    if (new Set(labelIds).size !== labelIds.length) {
        throw new BadRequestException('Duplicate labels are not allowed')
    }

    return labelIds
}