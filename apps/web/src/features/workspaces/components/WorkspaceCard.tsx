import type { WorkspaceListItem } from '../types/workspace.types'

import { ArrowUpRight, CalendarDays, FolderKanban, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'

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
  const projectLabel = workspace._count.projects === 1 ? 'project' : 'projects'
  const memberLabel = workspace._count.members === 1 ? 'member' : 'members'

  return (
    <Link to={`/workspaces/${workspace.id}`} className={styles.card}>
      <div className={styles.top}>
        <div className={styles.icon}><FolderKanban size={21} strokeWidth={1.8} /></div>
        {role && <span className={`${styles.role} ${styles[role.toLowerCase()]}`}>{roleLabels[role]}</span>}
      </div>

      <div className={styles.content}>
        <h3>{workspace.name}</h3>

        <div className={styles.meta}>
          <span><CalendarDays size={14} /> Created {createdAt}</span>
          <span><UsersRound size={14} /> {workspace._count.members} {memberLabel}</span>
          <span><FolderKanban size={14} /> {workspace._count.projects} {projectLabel}</span>
        </div>
      </div>
      <div className={styles.footer}>Open workspace <ArrowUpRight size={17} className={styles.arrow} /></div>
    </Link>
  )
}
