import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
} from '@nestjs/common'
import {
  CurrentUser,
  Public,
  SignInService,
} from '@nestjs/authentication'
import type { AuthUser } from './auth.types.js'
import { AuthService } from './auth.service.js'

interface LoginBody {
  username: string
  password: string
}

function isLoginBody(body: unknown): body is LoginBody {
  if (typeof body !== 'object' || body === null) return false
  const candidate = body as Record<string, unknown>
  return (
    typeof candidate.username === 'string' &&
    candidate.username.trim().length > 0 &&
    candidate.username.length <= 64 &&
    typeof candidate.password === 'string' &&
    candidate.password.length > 0 &&
    candidate.password.length <= 4096
  )
}

@Controller('api/auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly signInService: SignInService,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() body: unknown) {
    if (!isLoginBody(body)) {
      throw new BadRequestException('Enter a username and password')
    }

    const user = await this.authService.verifyCredentials(
      body.username.trim(),
      body.password,
    )
    await this.signInService.signIn(user.id, { method: 'password' })

    return { user }
  }

  @Get('me')
  currentUser(@CurrentUser() user: AuthUser) {
    return { user }
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout() {
    if (!(await this.signInService.signOut())) {
      throw new UnauthorizedException()
    }
  }
}
