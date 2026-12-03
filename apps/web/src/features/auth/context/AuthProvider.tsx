import {
    createContext,
    useCallback,
    useEffect,
    useState,
    type ReactNode,
} from 'react'

import {
    getCurrentUser,
    login as loginRequest,
    logout as logoutRequest,
} from '../services/auth.service'

import type {
    AuthUser,
    LoginCredentials,
} from '../types/auth.types'

interface AuthContextValue {
    user: AuthUser | null
    isAuthenticated: boolean
    isLoading: boolean
    login: (credentials: LoginCredentials) => Promise<void>
    logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

interface AuthProviderProps {
    children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
    const [user, setUser] = useState<AuthUser | null>(null)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        let active = true

        getCurrentUser()
            .then(({ user: currentUser }) => {
                if (active) setUser(currentUser)
            })
            .catch(() => {
                if (active) setUser(null)
            })
            .finally(() => {
                if (active) setIsLoading(false)
            })

        return () => {
            active = false
        }
    }, [])

    const login = useCallback(async (credentials: LoginCredentials) => {
        const { user: authenticatedUser } = await loginRequest(credentials)
        setUser(authenticatedUser)
    }, [])

    const logout = useCallback(async () => {
        await logoutRequest()
        setUser(null)
    }, [])

    return (
        <AuthContext.Provider
            value={{
                user,
                isAuthenticated: user !== null,
                isLoading,
                login,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    )
}