import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'

import { changePassword } from '../../services/settings.service.ts'
import { Eye, EyeOff } from 'lucide-react'

import './security-settings.css'

export function SecuritySettings() {
    const [currentPassword, setCurrentPassword] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')

    const [showCurrentPassword, setShowCurrentPassword] = useState(false)
    const [showNewPassword, setShowNewPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)

    const [isSaving, setIsSaving] = useState(false)

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        if (isSaving) return

        if (newPassword.length < 8 || newPassword.length > 1024) {
            toast.error('New password must be between 8 and 1024 characters.')
            return
        }

        if (newPassword !== confirmPassword) {
            toast.error('New passwords do not match.')
            return
        }

        if (currentPassword === newPassword) {
            toast.error('New password must be different from the current password.')
            return
        }

        setIsSaving(true)

        try {
            await changePassword({
                currentPassword,
                newPassword,
            })

            setCurrentPassword('')
            setNewPassword('')
            setConfirmPassword('')

            toast.success('Password changed successfully.')
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : 'Unable to change your password. Please try again.',
            )
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <form className="security-settings" onSubmit={handleSubmit}>
            <section className="security-settings__section">
                <div className="security-settings__section-header">
                    <h2>Change password</h2>
                    <p>
                        Choose a strong password to keep your account secure.
                    </p>
                </div>

                <div className="security-settings__fields">
                    <label className="security-settings__field">
                        <span>Current password</span>

                        <div className="security-settings__password-wrapper">
                            <input
                                aria-label="Current password"
                                type={showCurrentPassword ? 'text' : 'password'}
                                value={currentPassword}
                                onChange={(event) => setCurrentPassword(event.target.value)}
                                autoComplete="current-password"
                                maxLength={4096}
                                required
                            />

                            <button
                                type="button"
                                onClick={() => setShowCurrentPassword((value) => !value)}
                                aria-label={showCurrentPassword ? 'Hide password' : 'Show password'}
                            >
                                {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </label>

                    <label className="security-settings__field">
                        <span>New password</span>

                        <div className="security-settings__password-wrapper">
                            <input
                                aria-label="New password"
                                type={showNewPassword ? 'text' : 'password'}
                                value={newPassword}
                                onChange={(event) => setNewPassword(event.target.value)}
                                autoComplete="new-password"
                                minLength={8}
                                maxLength={1024}
                                required
                            />

                            <button
                                type="button"
                                onClick={() => setShowNewPassword((value) => !value)}
                                aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                            >
                                {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>

                        <small>Password must contain at least 8 characters.</small>
                    </label>

                    <label className="security-settings__field">
                        <span>Confirm new password</span>

                        <div className="security-settings__password-wrapper">
                            <input
                                aria-label="Confirm new password"
                                type={showConfirmPassword ? 'text' : 'password'}
                                value={confirmPassword}
                                onChange={(event) => setConfirmPassword(event.target.value)}
                                autoComplete="new-password"
                                maxLength={1024}
                                required
                            />

                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword((value) => !value)}
                                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                            >
                                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </label>
                </div>
            </section>

            <div className="security-settings__actions">
                <button type="submit" disabled={isSaving}>
                    {isSaving ? 'Updating...' : 'Change password'}
                </button>
            </div>
        </form>
    )
}