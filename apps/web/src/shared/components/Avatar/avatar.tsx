import { useState } from 'react'
import styles from './avatar.module.css'

export type AvatarSize = 'sm' | 'md' | 'lg'

interface AvatarProps {
    firstName?: string
    lastName?: string
    src?: string | null
    alt?: string
    size?: AvatarSize
    className?: string
}

export function Avatar({firstName, lastName, src, alt, size = 'md', className}: AvatarProps) {
    const [imageError, setImageError] = useState(false)

    const initials = `${firstName?.[0] ?? ''}${lastName?.[0] ?? ''}`
        .toUpperCase()

    const classNames = [
        styles.avatar,
        styles[size],
        className,
    ]
        .filter(Boolean)
        .join(' ')

    return (
        <div
            className={classNames}
            role="img"
            aria-label={alt ?? (`${firstName ?? ''} ${lastName ?? ''}`.trim() || 'User avatar')}
        >
            {src && !imageError ? (
                <img
                    src={src}
                    alt=""
                    className={styles.image}
                    onError={() => setImageError(true)}
                />
            ) : (
                <span className={styles.initials} aria-hidden="true">
                    {initials || '?'}
                </span>
            )}
        </div>
    )
}
