import type { AuthUser } from '../../auth/auth.types.js'

import { CurrentUser } from '@nestjs/authentication'
import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Put,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'

import { maxAvatarBytes } from './avatar-image.js'
import { AvatarsService } from './avatars.service.js'

@Controller('api')
export class AvatarsController {
  constructor(private readonly avatarsService: AvatarsService) {}

  @Put('users/me/avatar')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: maxAvatarBytes, files: 1 } }))
  async upload(@UploadedFile() file: { buffer: Buffer } | undefined, @CurrentUser() user: AuthUser) {
    if (!file) throw new BadRequestException('An image file is required')

    return { avatar: await this.avatarsService.save(user.id, file.buffer) }
  }

  @Delete('users/me/avatar')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@CurrentUser() user: AuthUser) {
    await this.avatarsService.remove(user.id)
  }

  @Get('avatars/:id')
  @Header('Cache-Control', 'private, max-age=86400, immutable')
  @Header('X-Content-Type-Options', 'nosniff')
  async find(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    const { contentType, data } = await this.avatarsService.findVisible(id, user.id)

    return new StreamableFile(data, { type: contentType, length: data.length })
  }
}
