import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { deleteAvatar, uploadAvatar } from '../../services/settings.service.ts'
import { prepareAvatar } from '../../utils/prepare-avatar.ts'
import { AvatarSettings } from './avatar-settings'

vi.mock('../../services/settings.service.ts', () => ({
    deleteAvatar: vi.fn(),
    uploadAvatar: vi.fn(),
}))
vi.mock('../../utils/prepare-avatar.ts', () => ({
    avatarTypes: ['image/png'],
    prepareAvatar: vi.fn(),
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const user = {
    id: 'user-1',
    username: 'john',
    email: 'john@example.com',
    firstName: 'John',
    lastName: 'Doe',
    role: 'USER' as const,
}
const file = new File(['image'], 'me.png', { type: 'image/png' })

function setup(avatar: { id: string } | null = null) {
    const onChange = vi.fn()
    render(<AvatarSettings user={{ ...user, avatar }} onChange={onChange} />)
    return { browser: userEvent.setup(), onChange }
}

describe('AvatarSettings', () => {
    beforeEach(() => {
        vi.mocked(prepareAvatar).mockReset()
        vi.mocked(uploadAvatar).mockReset()
        vi.mocked(deleteAvatar).mockReset()
    })
    afterEach(cleanup)

    it('uploads the prepared image', async () => {
        const prepared = new Blob(['small'])
        vi.mocked(prepareAvatar).mockResolvedValue(prepared)
        vi.mocked(uploadAvatar).mockResolvedValue({ avatar: { id: 'avatar-1' } })
        const { browser, onChange } = setup()
        expect(screen.queryByRole('button', { name: 'Remove photo' })).not.toBeInTheDocument()

        await browser.upload(screen.getByLabelText('Profile picture file'), file)

        await waitFor(() => expect(onChange).toHaveBeenCalledWith({ id: 'avatar-1' }))
        expect(prepareAvatar).toHaveBeenCalledWith(file)
        expect(uploadAvatar).toHaveBeenCalledWith(prepared)
    })

    it('does not upload an image that cannot be prepared', async () => {
        vi.mocked(prepareAvatar).mockRejectedValue(new Error('Bad image'))
        const { browser, onChange } = setup()

        await browser.upload(screen.getByLabelText('Profile picture file'), file)

        await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Bad image'))
        expect(uploadAvatar).not.toHaveBeenCalled()
        expect(onChange).not.toHaveBeenCalled()
        expect(screen.getByRole('button', { name: 'Upload photo' })).toBeEnabled()
    })

    it('removes the picture', async () => {
        vi.mocked(deleteAvatar).mockResolvedValue(undefined)
        const { browser, onChange } = setup({ id: 'avatar-1' })

        await browser.click(screen.getByRole('button', { name: 'Remove photo' }))

        await waitFor(() => expect(onChange).toHaveBeenCalledWith(null))
    })

    it('keeps the picture when removal fails', async () => {
        vi.mocked(deleteAvatar).mockRejectedValue(new Error('Removal failed'))
        const { browser, onChange } = setup({ id: 'avatar-1' })

        await browser.click(screen.getByRole('button', { name: 'Remove photo' }))

        await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Removal failed'))
        expect(onChange).not.toHaveBeenCalled()
    })
})
