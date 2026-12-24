import type { Workspace, WorkspaceRole } from '@/features/workspaces/types/workspace.types.ts'

import { CalendarDays, UserRound, Users } from 'lucide-react'

import styles from './workspace-stats.module.css'

interface WorkspaceStatsProps {
  workspace: Workspace
  role?: WorkspaceRole
}

export function WorkspaceStats({ workspace, role }: WorkspaceStatsProps) {
  const createdAt = new Intl.DateTimeFormat('en', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(workspace.createdAt))

  const stats = [
    {
      label: 'Owner',
      value: `${workspace.owner.firstName} ${workspace.owner.lastName}`,
      icon: UserRound,
    },
    { label: 'Members', value: workspace.members.length, icon: Users },
    { label: 'Created', value: createdAt, icon: CalendarDays },
    { label: 'Your role', value: role ?? 'Unknown', icon: UserRound },
  ]

  return (
    <section className={styles.stats} aria-label="Workspace details" data-testid="workspace-stats">
      {stats.map(({ label, value, icon: Icon }) => (
        <article className={styles.statCard} key={label}>
          <div className={styles.statIcon}>
            <Icon size={20} />
          </div>
          <div>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        </article>
      ))}
    </section>
  )
}
