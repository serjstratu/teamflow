import type { Project, ProjectStatus } from '../../types'
import type { WorkspaceListItem } from '../../features/workspaces/types/workspace.types.ts'

import { Building2, Plus, RotateCw } from 'lucide-react'
import { toast } from 'sonner'
import { useEffect, useState } from 'react'

import { createProject, getProjects, updateProject } from '../../features/projects/services/projects.service.ts'
import { CreateProjectDialog } from './components/CreateProjectDialog.tsx'
import { ProjectsList } from './components/ProjectsList.tsx'
import { getWorkspaces } from '../../features/workspaces/services/workspaces.service.ts'
import styles from './projects-page.module.css'

export function ProjectsPage() {
  const [workspaces, setWorkspaces] = useState<WorkspaceListItem[]>([])
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState('')
  const [projects, setProjects] = useState<Project[]>([])
  const [loadedProjectQueryKey, setLoadedProjectQueryKey] = useState('')
  const [isLoadingWorkspaces, setIsLoadingWorkspaces] = useState(true)
  const [workspaceError, setWorkspaceError] = useState('')
  const [projectError, setProjectError] = useState('')
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [updatingProjectId, setUpdatingProjectId] = useState<string | null>(null)
  const [workspaceReloadKey, setWorkspaceReloadKey] = useState(0)
  const [projectReloadKey, setProjectReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    getWorkspaces()
      .then(({ workspaces: results }) => {
        if (!active) return
        setWorkspaces(results)
        setWorkspaceError('')
        setSelectedWorkspaceId((current) => current || results[0]?.id || '')
      })
      .catch((cause: unknown) => {
        if (active) {
          setWorkspaceError(cause instanceof Error ? cause.message : 'Unable to load workspaces.')
        }
      })
      .finally(() => {
        if (active) setIsLoadingWorkspaces(false)
      })

    return () => {
      active = false
    }
  }, [workspaceReloadKey])

  useEffect(() => {
    if (!selectedWorkspaceId) return

    let active = true
    const queryKey = `${selectedWorkspaceId}:${projectReloadKey}`

    getProjects(selectedWorkspaceId)
      .then(({ projects: results }) => {
        if (!active) return
        setProjects(results)
        setProjectError('')
        setLoadedProjectQueryKey(queryKey)
      })
      .catch((cause: unknown) => {
        if (!active) return
        setProjectError(cause instanceof Error ? cause.message : 'Unable to load projects.')
        setLoadedProjectQueryKey(queryKey)
      })

    return () => {
      active = false
    }
  }, [selectedWorkspaceId, projectReloadKey])

  const selectedWorkspace = workspaces.find((workspace) => workspace.id === selectedWorkspaceId)
  const canManageProjects = ['OWNER', 'ADMIN'].includes(selectedWorkspace?.members[0]?.role ?? '')
  const projectQueryKey = `${selectedWorkspaceId}:${projectReloadKey}`
  const isLoadingProjects = Boolean(selectedWorkspaceId) && loadedProjectQueryKey !== projectQueryKey

  async function handleCreate(input: Parameters<typeof createProject>[1]): Promise<boolean> {
    if (!selectedWorkspaceId) return false

    setIsCreating(true)
    try {
      await createProject(selectedWorkspaceId, input)
      setIsCreateOpen(false)
      toast.success('Project created', {
        description: `${input.name} is ready in ${selectedWorkspace?.name}.`,
      })
      setProjectReloadKey((key) => key + 1)
      return true
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Unable to create project.')
      return false
    } finally {
      setIsCreating(false)
    }
  }

  async function handleStatusChange(project: Project, status: ProjectStatus) {
    if (!selectedWorkspaceId || project.status === status) return

    setUpdatingProjectId(project.id)
    try {
      const { project: updated } = await updateProject(selectedWorkspaceId, project.id, { status })
      setProjects((current) => current.map((item) => (item.id === updated.id ? updated : item)))
      toast.success('Project status updated', { description: `${project.name} status changed.` })
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Unable to update project.')
    } finally {
      setUpdatingProjectId(null)
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>PLAN AND TRACK</span>
          <h1>Projects</h1>
          <p>Keep your workspace projects organized and moving forward.</p>
        </div>
        <div className={styles.headerActions}>
          <label className={styles.workspacePicker}>
            <Building2 size={17} aria-hidden="true" />
            <span className={styles.visuallyHidden}>Workspace</span>
            <select
              aria-label="Select workspace"
              value={selectedWorkspaceId}
              onChange={(event) => setSelectedWorkspaceId(event.target.value)}
              disabled={isLoadingWorkspaces || workspaces.length === 0}
            >
              {workspaces.length === 0 && <option value="">No workspaces</option>}
              {workspaces.map((workspace) => (
                <option key={workspace.id} value={workspace.id}>{workspace.name}</option>
              ))}
            </select>
          </label>
          {canManageProjects && (
            <button className={styles.createButton} type="button" onClick={() => setIsCreateOpen(true)}>
              <Plus size={17} aria-hidden="true" /> New project
            </button>
          )}
        </div>
      </header>

      <CreateProjectDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        workspaceName={selectedWorkspace?.name}
        isCreating={isCreating}
        onSubmit={handleCreate}
      />

      {workspaceError ? (
        <section className={styles.stateCard} role="alert">
          <p>{workspaceError}</p>
          <button type="button" onClick={() => {
            setIsLoadingWorkspaces(true)
            setWorkspaceReloadKey((key) => key + 1)
          }}><RotateCw size={15} /> Try again</button>
        </section>
      ) : !isLoadingWorkspaces && workspaces.length === 0 ? (
        <section className={styles.stateCard}>
          <span className={styles.stateIcon}><Building2 size={22} /></span>
          <h2>Create or join a workspace first</h2>
          <p>Projects belong to a workspace. Once you have one, you can see its projects here.</p>
        </section>
      ) : (
        <ProjectsList
          projects={projects}
          workspaceName={selectedWorkspace?.name ?? ''}
          isLoading={isLoadingWorkspaces || isLoadingProjects}
          error={projectError}
          canManage={canManageProjects}
          updatingProjectId={updatingProjectId}
          onRetry={() => setProjectReloadKey((key) => key + 1)}
          onCreate={() => setIsCreateOpen(true)}
          onStatusChange={(project, status) => void handleStatusChange(project, status)}
        />
      )}
    </main>
  )
}

export default ProjectsPage
