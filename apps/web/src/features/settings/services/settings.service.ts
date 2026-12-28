import type {
    AvatarResponse,
    UpdateProfilePayload,
    UpdateProfileResponse,
} from '../types/settings.types'

const PROFILE_API_URL = '/api/users/me'
const AVATAR_API_URL = `${PROFILE_API_URL}/avatar`
const AUTH_API_URL = '/api/auth/change-password'

interface ChangePasswordPayload {
    currentPassword: string
    newPassword: string
}

interface ChangePasswordResponse {
    passwordChanged: true
}

async function parseError(response: Response): Promise<Error> {
    const body = (await response.json().catch(() => null)) as {
        message?: string | string[]
    } | null

    const message = Array.isArray(body?.message)
        ? body.message.join(' ')
        : body?.message

    if (message) {
        return new Error(message)
    }

    if (response.status === 401) {
        return new Error('Your session has expired. Please sign in again.')
    }

    if (response.status === 403) {
        return new Error('You do not have permission to perform this action.')
    }

    return new Error('Something went wrong. Please try again.')
}

export async function updateProfile(
    payload: UpdateProfilePayload,
): Promise<UpdateProfileResponse> {
    const response = await fetch(PROFILE_API_URL, {
        method: 'PATCH',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
    })

    if (!response.ok) {
        throw await parseError(response)
    }

    return response.json()
}

export async function uploadAvatar(image: Blob): Promise<AvatarResponse> {
    const body = new FormData()
    body.append('file', image, 'avatar')

    const response = await fetch(AVATAR_API_URL, {
        method: 'PUT',
        credentials: 'include',
        body,
    })

    if (!response.ok) {
        throw await parseError(response)
    }

    return response.json()
}

export async function deleteAvatar(): Promise<void> {
    const response = await fetch(AVATAR_API_URL, {
        method: 'DELETE',
        credentials: 'include',
    })

    if (!response.ok) {
        throw await parseError(response)
    }
}

export async function changePassword(
    payload: ChangePasswordPayload,
): Promise<ChangePasswordResponse> {
    const response = await fetch(AUTH_API_URL, {
        method: 'PATCH',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
    })

    if (!response.ok) {
        throw await parseError(response)
    }

    return response.json()
}