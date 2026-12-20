export interface ChangePasswordDto {
    currentPassword: string
    newPassword: string
}

export function isChangePasswordDto(
    body: unknown,
): body is ChangePasswordDto {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        return false
    }

    const candidate = body as Record<string, unknown>

    return (
        Object.keys(candidate).length === 2 &&
        typeof candidate.currentPassword === 'string' &&
        candidate.currentPassword.length > 0 &&
        candidate.currentPassword.length <= 4096 &&
        typeof candidate.newPassword === 'string' &&
        candidate.newPassword.length >= 8 &&
        candidate.newPassword.length <= 1024
    )
}