import type { Project, ProjectStatus } from '@/types'

import { FolderKanban, Plus, RotateCw } from 'lucide-react'

import { Loader } from '@/shared/components'
import { ProjectCard } from './ProjectCard.tsx'
import styles from '../projects-page.module.css'

interface ProjectsListProps {
  projects: Project[]
  workspaceName: string
  isLoading: boolean
  error: string
  canManage: boolean
  updatingProjectId: string | null
  onRetry: () => void
  onCreate: () => void
  onStatusChange: (project: Project, status: ProjectStatus) => void
}

export function ProjectsList({
  projects,
  workspaceName,
  isLoading,
  error,
  canManage,
  updatingProjectId,
  onRetry,
  onCreate,
  onStatusChange,
}: ProjectsListProps) {
  if (isLoading) {
    return <section className={styles.stateCard}><Loader label="Loading projects" /></section>
  }

  if (error) {
    return (
      <section className={styles.stateCard} role="alert">
        <p>{error}</p>
        <button type="button" onClick={onRetry}><RotateCw size={15} /> Try again</button>
      </section>
    )
  }

  if (projects.length === 0) {
    return (
      <section className={styles.stateCard}>
        <span className={styles.stateIcon}><FolderKanban size={22} /></span>
        <h2>No projects yet</h2>
        <p>{canManage ? 'Create the first project for this workspace.' : 'Projects you can access will appear here.'}</p>
        {canManage && (
          <button className={styles.emptyCreateButton} type="button" onClick={onCreate}>
            <Plus size={16} /> Create a project
          </button>
        )}
      </section>
    )
  }

  return (
    <>
      <div className={styles.listSummary}>
        <span>{projects.length} {projects.length === 1 ? 'project' : 'projects'}</span>
        <span>{workspaceName}</span>
      </div>
      <section className={styles.projectGrid} aria-label={`${workspaceName} projects`}>
        {projects.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            canManage={canManage}
            isUpdating={updatingProjectId === project.id}
            onStatusChange={onStatusChange}
          />
        ))}
      </section>
    </>
  )
}
