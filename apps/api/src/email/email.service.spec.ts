import {
    InternalServerErrorException,
} from '@nestjs/common'
import nodemailer from 'nodemailer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EmailService } from './email.service.js'

const { sendMail } = vi.hoisted(() => ({
    sendMail: vi.fn(),
}))

vi.mock('nodemailer', () => ({
    default: {
        createTransport: vi.fn(() => ({
            sendMail,
        })),
    },
}))

describe('EmailService', () => {
    beforeEach(() => {
        vi.clearAllMocks()

        vi.stubEnv('SMTP_HOST', 'sandbox.smtp.mailtrap.io')
        vi.stubEnv('SMTP_PORT', '2525')
        vi.stubEnv('SMTP_USER', 'test-user')
        vi.stubEnv('SMTP_PASSWORD', 'test-password')
        vi.stubEnv('SMTP_FROM', 'TeamFlow <hello@example.com>')
        vi.stubEnv('APP_URL', 'http://localhost:5173')

        sendMail.mockResolvedValue({ messageId: 'test-message-id' })
    })

    it('configures SMTP transporter', () => {
        new EmailService()

        expect(nodemailer.createTransport).toHaveBeenCalledWith({
            host: 'sandbox.smtp.mailtrap.io',
            port: 2525,
            auth: {
                user: 'test-user',
                pass: 'test-password',
            },
        })
    })

    it('sends verification email with activation link', async () => {
        const service = new EmailService()

        await service.sendVerificationEmail(
            'john@example.com',
            'John',
            'test-token',
        )

        expect(sendMail).toHaveBeenCalledOnce()

        const email = sendMail.mock.calls[0][0]

        expect(email).toMatchObject({
            from: 'TeamFlow <hello@example.com>',
            to: 'john@example.com',
            subject: 'Activate your TeamFlow account',
        })

        expect(email.text).toContain(
            'http://localhost:5173/activate?token=test-token',
        )

        expect(email.html).toContain(
            'http://localhost:5173/activate?token=test-token',
        )
    })

    it('escapes HTML in first name', async () => {
        const service = new EmailService()

        await service.sendVerificationEmail(
            'john@example.com',
            '<script>alert("xss")</script>',
            'test-token',
        )

        const email = sendMail.mock.calls[0][0]

        expect(email.html).not.toContain('<script>')
        expect(email.html).toContain('&lt;script&gt;')
    })

    it('throws InternalServerErrorException when SMTP fails', async () => {
        sendMail.mockRejectedValue(new Error('SMTP connection failed'))

        const service = new EmailService()

        await expect(
            service.sendVerificationEmail(
                'john@example.com',
                'John',
                'test-token',
            ),
        ).rejects.toThrow(InternalServerErrorException)
    })

    it('throws when SMTP configuration is incomplete', () => {
        vi.stubEnv('SMTP_PASSWORD', '')

        expect(() => new EmailService()).toThrow(
            'SMTP configuration is incomplete',
        )
    })
})
