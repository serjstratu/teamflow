import { BadRequestException, NotFoundException } from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { PrismaService } from '../../prisma/prisma.service.js'
import { detectAvatarType } from './avatar-image.js'
import { AvatarsService } from './avatars.service.js'

const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1])

describe('detectAvatarType', () => {
  it.each([
    ['image/png', png],
    ['image/jpeg', Buffer.from([0xff, 0xd8, 0xff, 0xe0])],
    ['image/webp', Buffer.from('RIFF\0\0\0\0WEBPVP8 ', 'latin1')],
  ])('detects %s', (type, data) => {
    expect(detectAvatarType(data)).toBe(type)
  })

  it.each(['', '<svg xmlns="http://www.w3.org/2000/svg"/>', '<html lang="en">', 'RIFF\0\0\0\0WAVE'])(
    'rejects other content: %j',
    (content) => {
      expect(detectAvatarType(Buffer.from(content))).toBeNull()
    },
  )
})

describe('AvatarsService', () => {
  const userAvatar = { upsert: vi.fn(), deleteMany: vi.fn(), findFirst: vi.fn() }
  let service: AvatarsService

  beforeEach(() => {
    vi.clearAllMocks()
    service = new AvatarsService({ userAvatar } as unknown as PrismaService)
  })

  it('stores the detected type under a new id on every upload', async () => {
    userAvatar.upsert.mockResolvedValue({ id: 'avatar-1' })

    await expect(service.save('user-1', png)).resolves.toEqual({ id: 'avatar-1' })
    await service.save('user-1', png)

    const [first, second] = userAvatar.upsert.mock.calls.map(([query]) => query)
    expect(first.where).toEqual({ userId: 'user-1' })
    expect(first.create).toMatchObject({ userId: 'user-1', contentType: 'image/png' })
    expect(first.select).toEqual({ id: true })
    expect(second.update.id).not.toBe(first.update.id)
  })

  it('does not store unsupported files', async () => {
    await expect(service.save('user-1', Buffer.from('<svg/>'))).rejects.toThrow(BadRequestException)
    expect(userAvatar.upsert).not.toHaveBeenCalled()
  })

  it('removes only the avatar of the given user', async () => {
    await service.remove('user-1')
    expect(userAvatar.deleteMany).toHaveBeenCalledWith({ where: { userId: 'user-1' } })
  })

  it('reports an avatar the viewer cannot see as not found', async () => {
    userAvatar.findFirst.mockResolvedValue(null)
    await expect(service.findVisible('avatar-1', 'user-2')).rejects.toThrow(NotFoundException)
  })
})
