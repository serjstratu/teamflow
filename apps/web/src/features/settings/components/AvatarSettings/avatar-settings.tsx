import { Trash2, Upload } from 'lucide-react'
import { useRef, useState, type ChangeEvent } from 'react'
import { toast } from 'sonner'

import type { AuthUser } from '../../../auth/types/auth.types.ts'
import { Avatar } from '@/shared/components'
import { deleteAvatar, uploadAvatar } from '../../services/settings.service.ts'
import { avatarTypes, prepareAvatar } from '../../utils/prepare-avatar.ts'
import styles from './avatar-settings.module.css'
import {avatarUrl} from "@/utils/avatar-url.ts";

interface AvatarSettingsProps {
    user: AuthUser
    onChange: (avatar: AuthUser['avatar']) => void
}

export function AvatarSettings({ user, onChange }: AvatarSettingsProps) {
    const inputRef = useRef<HTMLInputElement>(null)
    const [busy, setBusy] = useState<'upload' | 'remove' | null>(null)

    async function handleFile(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (!file) return

        setBusy('upload')
        try {
            const { avatar } = await uploadAvatar(await prepareAvatar(file))
            onChange(avatar)
            toast.success('Profile picture updated.')
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Unable to upload the picture.')
        } finally {
            setBusy(null)
        }
    }

    async function handleRemove() {
        setBusy('remove')
        try {
            await deleteAvatar()
            onChange(null)
            toast.success('Profile picture removed.')
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Unable to remove the picture.')
        } finally {
            setBusy(null)
        }
    }

    return (
        <div className={styles.avatarSettings}>
            <Avatar
                firstName={user.firstName}
                lastName={user.lastName}
                src={avatarUrl(user.avatar)}
                size="lg"
            />
            <div className={styles.info}>
                <h3>Profile picture</h3>
                <p>JPG, PNG, or WebP. The picture is cropped to a square.</p>
            </div>

            <input
                ref={inputRef}
                type="file"
                accept={avatarTypes.join(',')}
                aria-label="Profile picture file"
                onChange={handleFile}
                hidden
            />
            <div className={styles.actions}>
                <button
                    type="button"
                    className={styles.button}
                    disabled={busy !== null}
                    onClick={() => inputRef.current?.click()}
                >
                    <Upload size={15} aria-hidden="true" />
                    {busy === 'upload' ? 'Uploading…' : user.avatar ? 'Change photo' : 'Upload photo'}
                </button>
                {user.avatar && (
                    <button
                        type="button"
                        className={styles.button}
                        disabled={busy !== null}
                        onClick={handleRemove}
                    >
                        <Trash2 size={15} aria-hidden="true" />
                        {busy === 'remove' ? 'Removing…' : 'Remove photo'}
                    </button>
                )}
            </div>
        </div>
    )
}
