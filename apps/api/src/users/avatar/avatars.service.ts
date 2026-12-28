import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { randomUUID } from 'node:crypto'

import { PrismaService } from '../../prisma/prisma.service.js'
import { avatarSelect, detectAvatarType } from './avatar-image.js'

@Injectable()
export class AvatarsService {
  constructor(private readonly prisma: PrismaService) {}

  async save(userId: string, file: Buffer) {
    const contentType = detectAvatarType(file)
    if (!contentType) {
      throw new BadRequestException('Profile picture must be a JPG, PNG, or WebP image')
    }

    const image = { id: randomUUID(), contentType, data: new Uint8Array(file) }

    return this.prisma.userAvatar.upsert({
      where: { userId },
      create: { ...image, userId },
      update: image,
      ...avatarSelect,
    })
  }

  async remove(userId: string) {
    await this.prisma.userAvatar.deleteMany({ where: { userId } })
  }

  /** Users can see their own avatar and those of people they share a workspace with. */
  async findVisible(avatarId: string, viewerId: string) {
    const avatar = await this.prisma.userAvatar.findFirst({
      where: {
        id: avatarId,
        OR: [
          { userId: viewerId },
          {
            user: {
              workspaceMemberships: {
                some: {
                  status: 'ACTIVE',
                  workspace: { members: { some: { userId: viewerId, status: 'ACTIVE' } } },
                },
              },
            },
          },
        ],
      },
      select: { contentType: true, data: true },
    })

    if (!avatar) throw new NotFoundException('Avatar not found')

    return avatar
  }
}
