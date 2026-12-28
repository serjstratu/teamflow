import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { Avatar } from './avatar'

describe('Avatar', () => {
    afterEach(cleanup)

    it('renders user initials', () => {
        render(<Avatar firstName="Serghei" lastName="Stratu" />)

        expect(screen.getByRole('img')).toHaveTextContent('SS')
    })

    it('renders fallback when names are missing', () => {
        render(<Avatar />)

        expect(screen.getByRole('img')).toHaveTextContent('?')
    })

    it('renders image when src is provided', () => {
        render(
            <Avatar
                firstName="Serghei"
                lastName="Stratu"
                src="/avatar.jpg"
            />,
        )

        expect(screen.getByRole('img').querySelector('img'))
            .toHaveAttribute('src', '/avatar.jpg')
    })

    it('renders initials when image fails to load', () => {
        render(
            <Avatar
                firstName="Serghei"
                lastName="Stratu"
                src="/avatar.jpg"
            />,
        )

        fireEvent.error(screen.getByRole('img').querySelector('img')!)

        expect(screen.getByRole('img')).toHaveTextContent('SS')
    })

    it('tries again when the image changes after a failure', () => {
        const { rerender } = render(<Avatar firstName="Serghei" lastName="Stratu" src="/old.jpg" />)
        fireEvent.error(screen.getByRole('img').querySelector('img')!)

        rerender(<Avatar firstName="Serghei" lastName="Stratu" src="/new.jpg" />)

        expect(screen.getByRole('img').querySelector('img')).toHaveAttribute('src', '/new.jpg')
    })

    it('uses md size by default', () => {
        render(<Avatar firstName="Serghei" lastName="Stratu" />)

        expect(screen.getByRole('img').className).toContain('md')
    })

    it('supports custom size', () => {
        render(
            <Avatar
                firstName="Serghei"
                lastName="Stratu"
                size="lg"
            />,
        )

        expect(screen.getByRole('img').className).toContain('lg')
    })
})
