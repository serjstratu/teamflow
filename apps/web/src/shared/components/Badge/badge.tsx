import type { ReactNode } from 'react'
import styles from './badge.module.css'

export type BadgeVariant =
    | 'default'
    | 'success'
    | 'warning'
    | 'danger'
    | 'info'

export type BadgeSize = 'sm' | 'md'

interface BadgeProps {
    children: ReactNode
    variant?: BadgeVariant
    size?: BadgeSize
    className?: string
}

export function Badge({
                          children,
                          variant = 'default',
                          size = 'md',
                          className,
                      }: BadgeProps) {
    const classNames = [
        styles.badge,
        styles[variant],
        styles[size],
        className,
    ]
        .filter(Boolean)
        .join(' ')

    return (
        <span className={classNames}>
            {children}
        </span>
    )
}
