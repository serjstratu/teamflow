import type { Project, ProjectStatus } from '../../../types'

import { Building2, LockKeyhole } from 'lucide-react'

import styles from '../projects-page.module.css'

const statuses: ProjectStatus[] = ['ACTIVE', 'ON_HOLD', 'COMPLETED', 'ARCHIVED']

const statusLabels: Record<ProjectStatus, string> = {
  ACTIVE: 'Active',
  ON_HOLD: 'On hold',
  COMPLETED: 'Completed',
  ARCHIVED: 'Archived',
}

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
          <label className={styles.statusControl}>
            <span className={styles.visuallyHidden}>Change status for {project.name}</span>
            <select
              aria-label={`Change status for ${project.name}`}
              value={project.status}
              onChange={(event) => onStatusChange(project, event.target.value as ProjectStatus)}
              disabled={isUpdating}
            >
              {statuses.map((status) => (
                <option key={status} value={status}>{statusLabels[status]}</option>
              ))}
            </select>
          </label>
        )}
      </footer>
    </article>
  )
}
