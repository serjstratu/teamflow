import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { createHash, randomBytes } from 'node:crypto'

import { EmailService } from '../email/email.service.js'
import { PrismaService } from '../prisma/prisma.service.js'
import { avatarSelect } from '../users/avatar/avatar-image.js'

interface InviteWorkspaceMemberInput {
  username: string
  email: string
  firstName: string
  lastName: string
}

type WorkspaceInviteInput = InviteWorkspaceMemberInput | { email: string }

@Injectable()
export class WorkspacesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
  ) {}

  async create(name: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const workspace = await tx.workspace.create({
        data: {
          name,
          ownerId: userId,
        },
      })

      await tx.workspaceMember.create({
        data: {
          workspaceId: workspace.id,
          userId,
          role: 'OWNER',
          status: 'ACTIVE',
        },
      })

      return workspace
    })
  }

  async findAll(userId: string) {
    return this.prisma.workspace.findMany({
      where: {
        members: {
          some: {
            userId,
            status: 'ACTIVE',
          },
        },
      },
      select: {
        id: true,
        name: true,
        createdAt: true,
        updatedAt: true,
        ownerId: true,
        members: {
          where: {
            userId,
            status: 'ACTIVE',
          },
          select: {
            role: true,
          },
        },
        _count: {
          select: {
            members: { where: { status: 'ACTIVE' } },
            projects: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })
  }

  async findOne(id: string, userId: string) {
    const workspace = await this.prisma.workspace.findFirst({
      where: {
        id,
        members: {
          some: {
            userId,
            status: 'ACTIVE',
          },
        },
      },
      select: {
        id: true,
        name: true,
        createdAt: true,
        updatedAt: true,
        ownerId: true,
        owner: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true,
          },
        },
        members: {
          where: {
            status: 'ACTIVE',
          },
          select: {
            id: true,
            role: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                username: true,
                firstName: true,
                lastName: true,
                avatar: avatarSelect,
              },
            },
          },
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
    })

    if (!workspace) {
      throw new NotFoundException('Workspace not found')
    }

    return workspace
  }

  async inviteMember(
    workspaceId: string,
    inviterId: string,
    input: WorkspaceInviteInput,
  ) {
    const workspace = await this.prisma.workspace.findFirst({
      where: {
        id: workspaceId,
        members: {
          some: {
            userId: inviterId,
            status: 'ACTIVE',
            role: { in: ['OWNER', 'ADMIN'] },
          },
        },
      },
      select: { id: true, name: true },
    })

    if (!workspace) {
      throw new ForbiddenException(
        'You cannot invite members to this workspace',
      )
    }

    const token = randomBytes(32).toString('base64url')
    const tokenHash = createHash('sha256').update(token).digest('hex')
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)

    const invitee = await this.prisma.$transaction(async (tx) => {
      const emailUser = await tx.user.findUnique({ where: { email: input.email } })
      if (!('username' in input) && !emailUser) {
        throw new NotFoundException('No account found for this email')
      }
      const usernameUser = 'username' in input
        ? await tx.user.findUnique({ where: { username: input.username } })
        : null

      if (usernameUser && usernameUser.id !== emailUser?.id) {
        throw new ConflictException('Username already exists')
      }

      const user = emailUser ?? ('username' in input
        ? await tx.user.create({
          data: {
            username: input.username,
            email: input.email,
            firstName: input.firstName,
            lastName: input.lastName,
            passwordHash: null,
          },
          select: {
            id: true,
            email: true,
            firstName: true,
            passwordHash: true,
          },
        })
        : null)

      if (!user) throw new NotFoundException('No account found for this email')

      const existingMembership = await tx.workspaceMember.findUnique({
        where: { workspaceId_userId: { workspaceId, userId: user.id } },
      })

      if (existingMembership && user.passwordHash) {
        throw new ConflictException(
          'This user already belongs to the workspace',
        )
      }

      if (!existingMembership) {
        await tx.workspaceMember.create({
          data: {
            workspaceId,
            userId: user.id,
            role: 'MEMBER',
            status: 'ACTIVE',
          },
        })
      }

      const needsActivation = !user.passwordHash
      if (needsActivation) {
        await tx.emailVerificationToken.deleteMany({
          where: { userId: user.id },
        })
        await tx.emailVerificationToken.create({
          data: { tokenHash, userId: user.id, expiresAt },
        })
      }

      return { user, needsActivation }
    })

    await this.emailService.sendWorkspaceInvitationEmail(
      invitee.user.email,
      invitee.user.firstName,
      workspace.name,
      invitee.needsActivation ? token : undefined,
    )

    return { invited: true, workspaceId: workspace.id }
  }

  async remove(workspaceId: string, userId: string) {
    const workspace = await this.prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: {
        id: true,
        ownerId: true,
      },
    })

    if (!workspace) {
      throw new NotFoundException('Workspace not found')
    }

    if (workspace.ownerId !== userId) {
      throw new ForbiddenException(
          'Only the workspace owner can delete this workspace',
      )
    }

    await this.prisma.workspace.delete({
      where: { id: workspaceId },
    })

    return { deleted: true }
  }
}
