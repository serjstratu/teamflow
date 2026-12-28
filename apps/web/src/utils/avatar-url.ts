export interface UserAvatar {
    id: string
}

export function avatarUrl(avatar: UserAvatar | null | undefined): string | undefined {
    return avatar ? `/api/avatars/${encodeURIComponent(avatar.id)}` : undefined
}
