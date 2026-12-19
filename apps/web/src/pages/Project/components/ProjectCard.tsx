import type { Project, ProjectStatus } from '../../../types'

import { Archive, Building2, CheckCircle2, LockKeyhole, PauseCircle, PlayCircle } from 'lucide-react'

import { Select } from '../../../shared/components'
import styles from '../projects-page.module.css'

const statuses: ProjectStatus[] = ['ACTIVE', 'ON_HOLD', 'COMPLETED', 'ARCHIVED']

const statusLabels: Record<ProjectStatus, string> = {
  ACTIVE: 'Active',
  ON_HOLD: 'On hold',
  COMPLETED: 'Completed',
  ARCHIVED: 'Archived',
}

const statusIcons = { ACTIVE: PlayCircle, ON_HOLD: PauseCircle, COMPLETED: CheckCircle2, ARCHIVED: Archive }

const statusClasses: Record<ProjectStatus, string> = {
  ACTIVE: styles.statusActive,
  ON_HOLD: styles.statusOnHold,
  COMPLETED: styles.statusCompleted,
  ARCHIVED: styles.statusArchived,
}

interface ProjectCardProps {
  project: Project
  canManage: boolean
  isUpdating: boolean
  onStatusChange: (project: Project, status: ProjectStatus) => void
}

export function ProjectCard({ project, canManage, isUpdating, onStatusChange }: ProjectCardProps) {
  const isRestricted = project.visibility === 'RESTRICTED'

  return (
    <article className={styles.projectCard}>
      <div className={styles.cardTopline}>
        <span className={`${styles.visibilityBadge} ${isRestricted ? styles.restricted : ''}`}>
          {isRestricted ? <LockKeyhole size={14} /> : <Building2 size={14} />}
          {isRestricted ? 'Restricted' : 'Workspace'}
        </span>
        <span className={`${styles.statusBadge} ${statusClasses[project.status]}`}>
          <span />{statusLabels[project.status]}
        </span>
      </div>

      <h2>{project.name}</h2>
      <p className={styles.projectDescription}>{project.description || 'No description added.'}</p>

      <footer className={styles.cardFooter}>
        <span>
          Updated{' '}
          {new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(
            new Date(project.updatedAt),
          )}
        </span>
        {canManage && (
          <Select<ProjectStatus> ariaLabel={`Change status for ${project.name}`} value={project.status}
            onChange={(status) => onStatusChange(project, status)} disabled={isUpdating}
            options={statuses.map((status) => ({ value: status, label: statusLabels[status], icon: statusIcons[status], color: `var(--color-${status === 'ACTIVE' ? 'success' : status === 'ON_HOLD' ? 'warning' : status === 'COMPLETED' ? 'primary' : 'text-muted'})` }))} />
        )}
      </footer>
    </article>
  )
}
