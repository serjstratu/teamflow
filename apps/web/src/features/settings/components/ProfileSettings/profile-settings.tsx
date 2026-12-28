import { useEffect, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { useAuth } from '../../../auth/hooks/useAuth.ts'
import { updateProfile } from '../../services/settings.service.ts'
import { AvatarSettings } from '../AvatarSettings/avatar-settings.tsx'
import './profile-settings.css'

export function ProfileSettings() {
    const { user, updateUser } = useAuth()

    const [firstName, setFirstName] = useState(user?.firstName ?? '')
    const [lastName, setLastName] = useState(user?.lastName ?? '')
    const [username, setUsername] = useState(user?.username ?? '')
    const [isSaving, setIsSaving] = useState(false)

    const savedFirstName = user?.firstName
    const savedLastName = user?.lastName
    const savedUsername = user?.username

    useEffect(() => {
        setFirstName(savedFirstName ?? '')
        setLastName(savedLastName ?? '')
        setUsername(savedUsername ?? '')
    }, [savedFirstName, savedLastName, savedUsername])

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        if (!user || isSaving) return

        const payload = {
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            username: username.trim().toLowerCase(),
        }

        if (!payload.firstName || !payload.lastName || !payload.username) {
            toast.error('Please fill in all required fields.')
            return
        }

        setIsSaving(true)

        try {
            const { user: updatedUser } = await updateProfile(payload)

            updateUser(updatedUser)
            toast.success('Profile updated successfully.')
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : 'Unable to update your profile. Please try again.',
            )
        } finally {
            setIsSaving(false)
        }
    }

    if (!user) return null

    return (
        <form className="profile-settings" onSubmit={handleSubmit}>
            <section className="profile-settings__section">
                <AvatarSettings
                    user={user}
                    onChange={(avatar) => updateUser({ avatar })}
                />
            </section>

            <section className="profile-settings__section">
                <div className="profile-settings__field-grid">
                    <label className="profile-settings__field">
                        <span>First name</span>
                        <input
                            type="text"
                            value={firstName}
                            onChange={(event) => setFirstName(event.target.value)}
                            autoComplete="given-name"
                            required
                        />
                    </label>

                    <label className="profile-settings__field">
                        <span>Last name</span>
                        <input
                            type="text"
                            value={lastName}
                            onChange={(event) => setLastName(event.target.value)}
                            autoComplete="family-name"
                            required
                        />
                    </label>

                    <label className="profile-settings__field">
                        <span>Username</span>
                        <input
                            type="text"
                            value={username}
                            onChange={(event) => setUsername(event.target.value)}
                            autoComplete="username"
                            required
                        />
                    </label>

                    <label className="profile-settings__field">
                        <span>Email</span>
                        <input
                            type="email"
                            value={user.email}
                            readOnly
                            disabled
                        />
                        <small>Email address cannot be changed yet.</small>
                    </label>
                </div>
            </section>

            <div className="profile-settings__actions">
                <button type="submit" disabled={isSaving}>
                    {isSaving ? 'Saving...' : 'Save changes'}
                </button>
            </div>
        </form>
    )
}