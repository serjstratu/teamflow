export type UserRole = 'ADMIN' | 'USER'

export interface AuthUser {
  id: string
  username: string
  email: string
  firstName: string
  lastName: string
  role: UserRole
  avatar?: { id: string } | null
}

export interface LoginCredentials {
  username: string
  password: string
}

export interface AuthResponse {
  user: AuthUser
}
