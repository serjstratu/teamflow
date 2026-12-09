
import {
    Injectable,
    InternalServerErrorException,
} from '@nestjs/common'
import type { Transporter } from 'nodemailer'
import nodemailer from 'nodemailer'

@Injectable()
export class EmailService {
    private readonly transporter: Transporter
    private readonly appUrl: string
    private readonly from: string

    constructor() {
        const host = process.env.SMTP_HOST
        const port = Number(process.env.SMTP_PORT)
        const user = process.env.SMTP_USER
        const password = process.env.SMTP_PASSWORD

        this.appUrl = process.env.APP_URL ?? 'http://localhost:5173'
        this.from = process.env.SMTP_FROM ?? 'TeamFlow <hello@example.com>'

        if (!host || !port || !user || !password) {
            throw new Error('SMTP configuration is incomplete')
        }

        this.transporter = nodemailer.createTransport({
            host,
            port,
            auth: {
                user,
                pass: password,
            },
        })
    }

    async sendVerificationEmail(
        to: string,
        firstName: string,
        token: string,
    ): Promise<void> {
        const verificationUrl = new URL('/activate', this.appUrl)
        verificationUrl.searchParams.set('token', token)

        try {
            await this.transporter.sendMail({
                from: this.from,
                to,
                subject: 'Activate your TeamFlow account',
                text: [
                    `Hello ${firstName},`,
                    '',
                    'Your TeamFlow account has been created.',
                    'Use the link below to verify your email and set your password:',
                    '',
                    verificationUrl.toString(),
                ].join('\n'),
                html: `
          <h2>Welcome to TeamFlow, ${this.escapeHtml(firstName)}!</h2>
          <p>Your account has been created.</p>
          <p>Verify your email and set your password using the link below:</p>
          <p>
            <a href="${this.escapeHtml(verificationUrl.toString())}">
              Activate account
            </a>
          </p>
          <p>This link expires in 24 hours.</p>
        `,
            })
        } catch {
            throw new InternalServerErrorException(
                'Failed to send verification email',
            )
        }
    }

    private escapeHtml(value: string): string {
        return value
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
            .replaceAll('"', '&quot;')
            .replaceAll("'", '&#039;')
    }
}
