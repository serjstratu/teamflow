export interface AuthUser {
  id: string
  username: string
  email: string
  emailVerifiedAt: Date | null
  firstName: string
  lastName: string
  role: 'ADMIN' | 'USER'
}

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser
  }
}
