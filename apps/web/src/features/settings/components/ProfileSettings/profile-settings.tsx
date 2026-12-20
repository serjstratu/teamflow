import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../../../auth/hooks/useAuth.ts'
import { updateProfile } from '../../services/settings.service.ts'
import { toast } from 'sonner'
import {Avatar} from "../../../../shared/components";
import './profile-settings.css'

export function ProfileSettings() {
    const { user, updateUser } = useAuth()

    const [firstName, setFirstName] = useState(user?.firstName ?? '')
    const [lastName, setLastName] = useState(user?.lastName ?? '')
    const [username, setUsername] = useState(user?.username ?? '')
    const [isSaving, setIsSaving] = useState(false)

    useEffect(() => {
        if (!user) return

        setFirstName(user.firstName)
        setLastName(user.lastName)
        setUsername(user.username)
    }, [user])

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
                <div className="profile-settings__avatar">
                    <Avatar
                        firstName={firstName}
                        lastName={lastName}
                        size="lg"
                    />
                    <div>
                        <h3>Profile picture</h3>
                        <p>Avatar upload will be available later.</p>
                    </div>
                </div>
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