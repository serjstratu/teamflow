import type {
    AuthResponse,
    LoginCredentials,
} from '../types/auth.types'

const API_URL = '/api/auth'

export async function getCurrentUser(): Promise<AuthResponse> {
    const response = await fetch(`${API_URL}/me`, {
        credentials: 'include',
    })

    if (!response.ok) {
        throw new Error('Unauthorized')
    }

    return response.json()
}

export async function login(
    credentials: LoginCredentials,
): Promise<AuthResponse> {
    const response = await fetch(`${API_URL}/login`, {
        method: 'POST',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
    })

    if (!response.ok) {
        throw new Error(
            response.status === 401
                ? 'Incorrect username or password. Please try again.'
                : 'Unable to sign in right now. Please try again.',
        )
    }

    return response.json()
}

export async function logout(): Promise<void> {
    const response = await fetch(`${API_URL}/logout`, {
        method: 'POST',
        credentials: 'include',
    })

    if (!response.ok) {
        throw new Error('Could not end your session. Please try again.')
    }
}