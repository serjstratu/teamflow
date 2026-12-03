import { afterEach, describe, expect, it, vi } from 'vitest'
import { getCurrentUser, login, logout } from './auth.service'

const mockUser = {
    id: 'user-1',
    username: 'serj',
    email: 'serj@example.com',
    firstName: 'Serghei',
    lastName: 'Stratu',
    role: 'ADMIN' as const,
}

describe('auth.service', () => {
    afterEach(() => {
        vi.unstubAllGlobals()
    })

    describe('getCurrentUser', () => {
        it('returns the current user when the session is valid', async () => {
            const fetchMock = vi.fn().mockResolvedValue(
                new Response(JSON.stringify({ user: mockUser }), {
                    status: 200,
                    headers: { 'Content-Type': 'application/json' },
                }),
            )

            vi.stubGlobal('fetch', fetchMock)

            const result = await getCurrentUser()

            expect(result).toEqual({ user: mockUser })
            expect(fetchMock).toHaveBeenCalledWith('/api/auth/me', {
                credentials: 'include',
            })
        })

        it('throws an error when the session is invalid', async () => {
            vi.stubGlobal(
                'fetch',
                vi.fn().mockResolvedValue(new Response(null, { status: 401 })),
            )

            await expect(getCurrentUser()).rejects.toThrow('Unauthorized')
        })
    })

    describe('login', () => {
        it('sends credentials and returns the authenticated user', async () => {
            const fetchMock = vi.fn().mockResolvedValue(
                new Response(JSON.stringify({ user: mockUser }), {
                    status: 200,
                    headers: { 'Content-Type': 'application/json' },
                }),
            )

            vi.stubGlobal('fetch', fetchMock)

            const credentials = {
                username: 'serj',
                password: 'password123',
            }

            const result = await login(credentials)

            expect(result).toEqual({ user: mockUser })
            expect(fetchMock).toHaveBeenCalledWith('/api/auth/login', {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(credentials),
            })
        })

        it('throws a specific error for invalid credentials', async () => {
            vi.stubGlobal(
                'fetch',
                vi.fn().mockResolvedValue(new Response(null, { status: 401 })),
            )

            await expect(
                login({ username: 'serj', password: 'wrong' }),
            ).rejects.toThrow(
                'Incorrect username or password. Please try again.',
            )
        })

        it('throws a generic error when the server fails', async () => {
            vi.stubGlobal(
                'fetch',
                vi.fn().mockResolvedValue(new Response(null, { status: 500 })),
            )

            await expect(
                login({ username: 'serj', password: 'password123' }),
            ).rejects.toThrow(
                'Unable to sign in right now. Please try again.',
            )
        })
    })

    describe('logout', () => {
        it('sends a logout request', async () => {
            const fetchMock = vi.fn().mockResolvedValue(
                new Response(null, { status: 204 }),
            )

            vi.stubGlobal('fetch', fetchMock)

            await logout()

            expect(fetchMock).toHaveBeenCalledWith('/api/auth/logout', {
                method: 'POST',
                credentials: 'include',
            })
        })

        it('throws an error when logout fails', async () => {
            vi.stubGlobal(
                'fetch',
                vi.fn().mockResolvedValue(new Response(null, { status: 401 })),
            )

            await expect(logout()).rejects.toThrow(
                'Could not end your session. Please try again.',
            )
        })
    })
})
