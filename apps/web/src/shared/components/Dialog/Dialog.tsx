import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'

import styles from './dialog.module.css'

export type DialogSize = 'small' | 'medium' | 'large'

interface DialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    title: string
    description?: string
    size?: DialogSize
    children: ReactNode
}

export function Dialog({ open, onOpenChange, title, description, size = 'medium', children }: DialogProps) {
    return (
        <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
            <DialogPrimitive.Portal>
                <DialogPrimitive.Overlay className={styles.overlay} />

                <DialogPrimitive.Content
                    className={`${styles.content} ${styles[size]}`}
                    {...(!description ? { 'aria-describedby': undefined } : {})}
                >
                    <header className={styles.header}>
                        <div className={styles.heading}>
                            <DialogPrimitive.Title className={styles.title}>
                                {title}
                            </DialogPrimitive.Title>

                            {description && (
                                <DialogPrimitive.Description className={styles.description}>
                                    {description}
                                </DialogPrimitive.Description>
                            )}
                        </div>

                        <DialogPrimitive.Close asChild>
                            <button
                                type="button"
                                className={styles.closeButton}
                                aria-label="Close dialog"
                            >
                                <X size={18} aria-hidden="true" />
                            </button>
                        </DialogPrimitive.Close>
                    </header>

                    <div className={styles.body}>
                        {children}
                    </div>
                </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
    )
}