import type { INestApplication } from '@nestjs/common'
import type { App } from 'supertest/types.js'

import { Test } from '@nestjs/testing'
import request from 'supertest'

import { AppModule } from './../src/app.module.js'
import { PrismaService } from './../src/prisma/prisma.service.js'

// Uses the demo users created by prisma/seed.mjs.
const usernames = ['alex', 'maria', 'daniel']
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('image body'),
])

describe('Avatars (e2e)', () => {
  let app: INestApplication<App>
  let prisma: PrismaService
  let workspaceId: string
  let alex: ReturnType<typeof request.agent>
  let maria: ReturnType<typeof request.agent>
  let daniel: ReturnType<typeof request.agent>

  async function signIn(username: string) {
    const response = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ username, password: '123456' })
      .expect(200)
    // The session cookie is Secure, so an agent would not resend it over HTTP.
    const cookies = response.get('Set-Cookie') ?? []
    return request
      .agent(app.getHttpServer())
      .set('Cookie', cookies.map((cookie) => cookie.split(';')[0]).join('; '))
  }

  async function clearAvatars() {
    await prisma.userAvatar.deleteMany({ where: { user: { username: { in: usernames } } } })
  }

  async function upload(agent: typeof alex) {
    const response = await agent.put('/api/users/me/avatar').attach('file', png, 'me.png').expect(200)
    return (response.body as { avatar: { id: string } }).avatar.id
  }

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = module.createNestApplication()
    await app.init()
    prisma = app.get(PrismaService)

    const users = await prisma.user.findMany({
      where: { username: { in: ['alex', 'maria'] } },
      select: { id: true },
    })
    const workspace = await prisma.workspace.create({
      data: {
        name: 'Avatars e2e',
        ownerId: users[0].id,
        members: { create: users.map(({ id }) => ({ userId: id })) },
      },
    })
    workspaceId = workspace.id
    alex = await signIn('alex')
    maria = await signIn('maria')
    daniel = await signIn('daniel')
  })

  beforeEach(clearAvatars)

  afterAll(async () => {
    await clearAvatars()
    await prisma.workspace.delete({ where: { id: workspaceId } })
    await app.close()
  })

  it('stores the avatar and returns it with the current user', async () => {
    const id = await upload(alex)

    const me = await alex.get('/api/auth/me').expect(200)
    expect(me.body).toMatchObject({ user: { avatar: { id } } })

    const image = await alex.get(`/api/avatars/${id}`).expect(200)
    expect(image.headers['content-type']).toBe('image/png')
    expect(image.headers['x-content-type-options']).toBe('nosniff')
    expect(image.headers['cache-control']).toContain('private')
    expect(image.body).toEqual(png)
  })

  it('shows the avatar only to people sharing a workspace', async () => {
    const id = await upload(alex)

    await maria.get(`/api/avatars/${id}`).expect(200)
    await daniel.get(`/api/avatars/${id}`).expect(404)
    await request(app.getHttpServer()).get(`/api/avatars/${id}`).expect(401)
  })

  it('hides avatars from suspended members', async () => {
    const id = await upload(alex)
    const membership = { workspaceId, user: { username: 'maria' } }

    await prisma.workspaceMember.updateMany({ where: membership, data: { status: 'SUSPENDED' } })
    try {
      await maria.get(`/api/avatars/${id}`).expect(404)
    } finally {
      await prisma.workspaceMember.updateMany({ where: membership, data: { status: 'ACTIVE' } })
    }
  })

  it('exposes the avatar in the team and workspace members', async () => {
    const id = await upload(alex)

    const team = await maria.get(`/api/workspaces/${workspaceId}/team`).expect(200)
    const workspace = await maria.get(`/api/workspaces/${workspaceId}`).expect(200)
    const avatar = expect.objectContaining({ username: 'alex', avatar: { id } }) as unknown
    expect(team.body).toMatchObject({
      team: expect.arrayContaining([expect.objectContaining({ user: avatar })]) as unknown,
    })
    expect(workspace.body).toMatchObject({
      workspace: {
        members: expect.arrayContaining([expect.objectContaining({ user: avatar })]) as unknown,
      },
    })
  })

  it('replaces and removes the avatar', async () => {
    const first = await upload(alex)
    const second = await upload(alex)
    expect(second).not.toBe(first)
    await alex.get(`/api/avatars/${first}`).expect(404)

    await alex.delete('/api/users/me/avatar').expect(204)
    await alex.get(`/api/avatars/${second}`).expect(404)
    const me = await alex.get('/api/auth/me').expect(200)
    expect(me.body).toMatchObject({ user: { avatar: null } })
  })

  it('rejects missing, disguised, and oversized files', async () => {
    const url = '/api/users/me/avatar'
    await alex.put(url).expect(400)
    await alex.put(url).attach('file', Buffer.from('<svg/>'), 'me.png').expect(400)
    await alex.put(url).attach('file', Buffer.alloc(2 * 1024 * 1024 + 1), 'me.png').expect(413)
  })

  it('requires a session to upload and remove', async () => {
    const guest = request(app.getHttpServer())
    await guest.put('/api/users/me/avatar').expect(401)
    await guest.delete('/api/users/me/avatar').expect(401)
  })
})
