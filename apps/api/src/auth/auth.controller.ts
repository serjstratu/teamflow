import type { AuthUser } from './auth.types.js';

import { CurrentUser, Public, SignInService } from '@nestjs/authentication';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  UnauthorizedException,
} from '@nestjs/common';

import { AuthService } from './auth.service.js';

import {
  isChangePasswordDto,
} from './dto/change-password.dto.js'

interface LoginBody {
  username: string;
  password: string;
}

interface VerifyEmailBody {
  token: string;
}

interface SetPasswordBody {
  token: string;
  password: string;
}

function isLoginBody(body: unknown): body is LoginBody {
  if (typeof body !== 'object' || body === null) return false;
  const candidate = body as Record<string, unknown>;
  return (
    typeof candidate.username === 'string' &&
    candidate.username.trim().length > 0 &&
    candidate.username.length <= 64 &&
    typeof candidate.password === 'string' &&
    candidate.password.length > 0 &&
    candidate.password.length <= 4096
  );
}

function isVerifyEmailBody(body: unknown): body is VerifyEmailBody {
  if (typeof body !== 'object' || body === null || Array.isArray(body))
    return false;
  const candidate = body as Record<string, unknown>;
  return (
    typeof candidate.token === 'string' &&
    /^[A-Za-z0-9_-]{43}$/.test(candidate.token)
  );
}

function isSetPasswordBody(body: unknown): body is SetPasswordBody {
  if (typeof body !== 'object' || body === null || Array.isArray(body))
    return false;
  const candidate = body as Record<string, unknown>;
  return (
    typeof candidate.token === 'string' &&
    /^[A-Za-z0-9_-]{43}$/.test(candidate.token) &&
    typeof candidate.password === 'string' &&
    candidate.password.length >= 8 &&
    candidate.password.length <= 1024 &&
    Object.keys(candidate).length === 2
  );
}

@Controller('api/auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly signInService: SignInService,
  ) {}

  @Public()
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  verifyEmail(@Body() body: unknown) {
    if (!isVerifyEmailBody(body)) {
      throw new BadRequestException('A valid verification token is required');
    }

    return this.authService.verifyEmail(body.token);
  }

  @Public()
  @Post('set-password')
  @HttpCode(HttpStatus.OK)
  setPassword(@Body() body: unknown) {
    if (!isSetPasswordBody(body)) {
      throw new BadRequestException(
        'A valid activation token and a password between 8 and 1024 characters are required',
      );
    }

    return this.authService.setPassword(body.token, body.password);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() body: unknown) {
    if (!isLoginBody(body)) {
      throw new BadRequestException('Enter a username and password');
    }

    const user = await this.authService.verifyCredentials(
      body.username.trim(),
      body.password,
    );
    await this.signInService.signIn(user.id, { method: 'password' });

    return { user };
  }

  @Get('me')
  currentUser(@CurrentUser() user: AuthUser) {
    return { user };
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout() {
    if (!(await this.signInService.signOut())) {
      throw new UnauthorizedException();
    }
  }

  @Patch('change-password')
  @HttpCode(HttpStatus.OK)
  changePassword(
      @Body() body: unknown,
      @CurrentUser() user: AuthUser,
  ) {
    if (!isChangePasswordDto(body)) {
      throw new BadRequestException(
          'A current password and a new password between 8 and 1024 characters are required',
      )
    }

    return this.authService.changePassword(
        user.id,
        body.currentPassword,
        body.newPassword,
    )
  }
}
