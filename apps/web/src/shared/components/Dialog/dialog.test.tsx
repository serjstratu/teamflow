import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { Dialog } from './dialog.tsx'

describe('Dialog', () => {
    it('should render dialog with title and children', () => {
        render(
            <Dialog open onOpenChange={vi.fn()} title="Invite a teammate">
                <form>
                    <input aria-label="Email" />
                </form>
            </Dialog>,
        )

        expect(
            screen.getByRole('dialog', { name: 'Invite a teammate' }),
        ).toBeInTheDocument()

        expect(screen.getByRole('textbox', { name: 'Email' })).toBeInTheDocument()
    })

    it('should render description when provided', () => {
        render(
            <Dialog
                open
                onOpenChange={vi.fn()}
                title="Invite a teammate"
                description="Invite someone to your workspace."
            >
                <p>Dialog content</p>
            </Dialog>,
        )

        expect(
            screen.getByText('Invite someone to your workspace.'),
        ).toBeInTheDocument()
    })

    it('should not render description when it is not provided', () => {
        render(
            <Dialog open onOpenChange={vi.fn()} title="Invite a teammate">
                <p>Dialog content</p>
            </Dialog>,
        )

        const dialog = screen.getByRole('dialog', {
            name: 'Invite a teammate',
        })

        expect(dialog).not.toHaveAttribute('aria-describedby')
    })

    it('should call onOpenChange with false when close button is clicked', async () => {
        const user = userEvent.setup()
        const onOpenChange = vi.fn()

        render(
            <Dialog
                open
                onOpenChange={onOpenChange}
                title="Invite a teammate"
            >
                <p>Dialog content</p>
            </Dialog>,
        )

        await user.click(
            screen.getByRole('button', { name: 'Close dialog' }),
        )

        expect(onOpenChange).toHaveBeenCalledWith(false)
    })

    it('should call onOpenChange with false when Escape is pressed', async () => {
        const user = userEvent.setup()
        const onOpenChange = vi.fn()

        render(
            <Dialog
                open
                onOpenChange={onOpenChange}
                title="Invite a teammate"
            >
                <p>Dialog content</p>
            </Dialog>,
        )

        await user.keyboard('{Escape}')

        expect(onOpenChange).toHaveBeenCalledWith(false)
    })
})
