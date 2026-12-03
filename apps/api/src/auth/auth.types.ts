export interface AuthUser {
  id: string
  username: string
  email: string
  firstName: string
  lastName: string
  role: 'ADMIN' | 'USER'
}

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser
  }
}
