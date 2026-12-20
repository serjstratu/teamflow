import { BadRequestException } from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { UsersController } from './users.controller.js'
import { UsersService } from './users.service.js'

describe('UsersController', () => {
  let controller: UsersController

  const usersServiceMock = {
    create: vi.fn(),
  }

  const validBody = {
    username: 'john.doe',
    email: 'john@example.com',
    firstName: 'John',
    lastName: 'Doe',
  }

  beforeEach(() => {
    vi.resetAllMocks()
    controller = new UsersController(usersServiceMock as unknown as UsersService)
  })

  it('should create a user and return the user', async () => {
    const user = { id: 'user-1', ...validBody }
    usersServiceMock.create.mockResolvedValue({ user, verificationToken: 'token' })

    const result = await controller.create(validBody)

    expect(result).toEqual({ user })
    expect(usersServiceMock.create).toHaveBeenCalledOnce()
    expect(usersServiceMock.create).toHaveBeenCalledWith(validBody)
  })

  it('should trim fields and lowercase username and email', async () => {
    usersServiceMock.create.mockResolvedValue({ user: {} })

    await controller.create({
      username: ' John.Doe ',
      email: ' John@Example.com ',
      firstName: ' John ',
      lastName: ' Doe ',
    })

    expect(usersServiceMock.create).toHaveBeenCalledWith(validBody)
  })

  it.each([null, [], 'user', 123])('should reject an invalid body: %s', async (body) => {
    await expect(controller.create(body)).rejects.toThrow(BadRequestException)
    expect(usersServiceMock.create).not.toHaveBeenCalled()
  })

  it.each([
    { username: 'ab' },
    { email: 'invalid' },
    { firstName: '   ' },
    { lastName: '' },
    { firstName: 'a'.repeat(81) },
    { lastName: 'a'.repeat(81) },
    { extra: 'value' },
  ])('should reject invalid user fields: %s', async (fields) => {
    await expect(controller.create({ ...validBody, ...fields })).rejects.toThrow(BadRequestException)
    expect(usersServiceMock.create).not.toHaveBeenCalled()
  })
})
