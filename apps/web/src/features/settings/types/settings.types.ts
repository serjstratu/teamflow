import type { AuthUser } from '../../auth/types/auth.types'

export interface UpdateProfilePayload {
    username: string
    firstName: string
    lastName: string
}

export interface UpdateProfileResponse {
    user: AuthUser
}

export interface AvatarResponse {
    avatar: { id: string }
}
