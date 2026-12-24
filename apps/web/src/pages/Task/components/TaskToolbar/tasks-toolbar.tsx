import type { WorkspaceListItem } from '@/features/workspaces/types/workspace.types.ts'
import type { Project } from '@/types'

import { Building2, Flag, FolderKanban, Search } from 'lucide-react'

import { Select } from '@/shared/components'

import { priorityOptions } from '../../constants/task.constants.ts'
import styles from '../../tasks-page.module.css'

interface TasksToolbarProps {
  workspaces: WorkspaceListItem[]
  workspaceLoading: boolean
  projects: Project[]
  workspaceId: string
  projectId: string
  projectWorkspaceId: string
  search: string
  priorityFilter: string
  onWorkspaceChange: (id: string) => void
  onProjectChange: (id: string) => void
  onSearchChange: (value: string) => void
  onPriorityChange: (value: string) => void
}

export function TasksToolbar({
  workspaces,
  workspaceLoading,
  projects,
  workspaceId,
  projectId,
  projectWorkspaceId,
  search,
  priorityFilter,
  onWorkspaceChange,
  onProjectChange,
  onSearchChange,
  onPriorityChange,
}: TasksToolbarProps) {
  const projectOptions =
    projectWorkspaceId === workspaceId
      ? projects.map((project) => ({
          value: project.id,
          label: project.name,
          icon: FolderKanban,
        }))
      : []

  return (
    <section className={styles.toolbar} aria-label="Task controls">
      <Select
        ariaLabel="Workspace"
        value={workspaceId}
        disabled={workspaceLoading || !workspaces.length}
        placeholder="No workspaces"
        onChange={onWorkspaceChange}
        options={workspaces.map((workspace) => ({
          value: workspace.id,
          label: workspace.name,
          icon: Building2,
        }))}
      />

      <Select
        ariaLabel="Project"
        value={projectId}
        disabled={!projectId}
        placeholder="Select project"
        onChange={onProjectChange}
        options={projectOptions}
      />

      <div className={styles.filters}>
        <label className={styles.search}>
          <Search size={16} />

          <span className={styles.srOnly}>Search tasks</span>

          <input
            placeholder="Search tasks"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </label>

        <Select
          ariaLabel="Filter by priority"
          value={priorityFilter}
          onChange={onPriorityChange}
          options={[{ value: 'ALL', label: 'All priorities', icon: Flag }, ...priorityOptions]}
        />
      </div>
    </section>
  )
}
