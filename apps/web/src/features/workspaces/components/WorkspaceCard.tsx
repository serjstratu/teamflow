import { Link } from 'react-router-dom'
import { ArrowUpRight, FolderKanban } from 'lucide-react'

import type { WorkspaceListItem } from '../types/workspace.types'

import styles from './workspace-card.module.css'

interface WorkspaceCardProps {
    workspace: WorkspaceListItem
}

const roleLabels = {
    OWNER: 'Owner',
    ADMIN: 'Admin',
    MEMBER: 'Member',
} as const

export function WorkspaceCard({ workspace }: WorkspaceCardProps) {
    const role = workspace.members[0]?.role

    const createdAt = new Intl.DateTimeFormat('en', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    }).format(new Date(workspace.createdAt))

    return (
        <Link
            to={`/workspaces/${workspace.id}`}
            className={styles.card}
        >
            <div className={styles.top}>
                <div className={styles.icon}>
                    <FolderKanban size={22} strokeWidth={1.8} />
                </div>

                <ArrowUpRight
                    size={20}
                    className={styles.arrow}
                />
            </div>

            <div className={styles.content}>
                <h3>{workspace.name}</h3>

                <span className={styles.date}>
                    Created {createdAt}
                </span>
            </div>

            {role && (
                <div className={styles.footer}>
                    <span className={`${styles.role} ${styles[role.toLowerCase()]}`}>
                        {roleLabels[role]}
                    </span>
                </div>
            )}
        </Link>
    )
}
