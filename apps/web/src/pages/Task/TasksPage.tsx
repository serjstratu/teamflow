import type { Task, TaskPriority, TaskStatus } from '@/features/tasks/types/task.types.ts'
import type { WorkspaceListItem } from '@/features/workspaces/types/workspace.types.ts'
import type { Project } from '@/types'

import { FolderKanban, ListTodo, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { getProjects } from '@/features/projects/services/projects.service.ts'
import {
  createTask,
  deleteTask,
  getTasks,
  updateTask,
} from '@/features/tasks/services/tasks.service.ts'
import { getWorkspaces } from '@/features/workspaces/services/workspaces.service.ts'
import { Loader } from '@/shared/components'

import { TaskDetails, TaskDialog, TasksBoard, TasksToolbar } from './components'
import shared from './task-shared.module.css'
import styles from './tasks-page.module.css'

export function TasksPage() {
  const [workspaces, setWorkspaces] = useState<WorkspaceListItem[]>([])
  const [workspaceId, setWorkspaceId] = useState('')
  const [projects, setProjects] = useState<Project[]>([])
  const [projectId, setProjectId] = useState('')
  const [projectWorkspaceId, setProjectWorkspaceId] = useState('')
  const [tasks, setTasks] = useState<Task[]>([])
  const [loadedTaskKey, setLoadedTaskKey] = useState('')
  const [workspaceLoading, setWorkspaceLoading] = useState(true)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const [reloadKey, setReloadKey] = useState(0)
  const [search, setSearch] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('ALL')
  const [dialog, setDialog] = useState<{ task: Task | null; editing: boolean } | null>(null)

  useEffect(() => {
    let active = true
    getWorkspaces()
      .then(({ workspaces: list }) => {
        if (!active) return
        setWorkspaces(list)
        setWorkspaceId((current) => current || list[0]?.id || '')
        setError('')
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load workspaces.')
      })
      .finally(() => {
        if (active) setWorkspaceLoading(false)
      })
    return () => {
      active = false
    }
  }, [reloadKey])

  useEffect(() => {
    if (!workspaceId) return
    let active = true
    getProjects(workspaceId)
      .then(({ projects: list }) => {
        if (!active) return
        setProjects(list)
        setProjectId((current) =>
          list.some((project) => project.id === current) ? current : (list[0]?.id ?? ''),
        )
        setProjectWorkspaceId(workspaceId)
        setError('')
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load projects.')
      })
    return () => {
      active = false
    }
  }, [workspaceId, reloadKey])

  const activeProjectId = projectWorkspaceId === workspaceId ? projectId : ''
  const taskKey = activeProjectId ? `${workspaceId}:${activeProjectId}:${revision}` : ''
  useEffect(() => {
    if (!activeProjectId) return
    let active = true
    getTasks(workspaceId, activeProjectId)
      .then((list) => {
        if (!active) return
        setTasks(list)
        setLoadedTaskKey(taskKey)
        setError('')
      })
      .catch((cause: unknown) => {
        if (!active) return
        setError(cause instanceof Error ? cause.message : 'Unable to load tasks.')
        setLoadedTaskKey(taskKey)
      })
    return () => {
      active = false
    }
  }, [workspaceId, activeProjectId, taskKey])

  const visibleTasks = tasks.filter(
    (task) =>
      (priorityFilter === 'ALL' || task.priority === priorityFilter) &&
      `${task.title} ${task.description ?? ''}`.toLowerCase().includes(search.trim().toLowerCase()),
  )

  async function save(form: FormData) {
    const title = String(form.get('title') ?? '').trim()
    const description = String(form.get('description') ?? '').trim()
    const priority = String(form.get('priority')) as TaskPriority
    const assignees = form.getAll('assignees').map(String)
    const labelIds = form.getAll('labelIds').map(String)
    const mainAssigneeId = String(form.get('mainAssigneeId') ?? '') || null
    const dueDate = String(form.get('dueDate') ?? '') || null
    if (!title) throw new Error('Enter a task title.')
    if (dialog?.task) {
      await updateTask(workspaceId, activeProjectId, dialog.task.id, {
        title,
        description: description || null,
        priority,
        assignees,
        mainAssigneeId,
        labelIds,
        dueDate,
        status: String(form.get('status')) as TaskStatus,
      })
      toast.success('Task updated')
    } else {
      await createTask(workspaceId, activeProjectId, {
        title,
        ...(description ? { description } : {}),
        priority,
        assignees,
        mainAssigneeId,
        labelIds,
        ...(dueDate ? { dueDate } : {}),
      })
      toast.success('Task created')
    }
    setRevision((value) => value + 1)
  }

  async function remove() {
    if (!dialog?.task) return
    await deleteTask(workspaceId, activeProjectId, dialog.task.id)
    toast.success('Task deleted')
    setRevision((value) => value + 1)
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>PROJECT WORK</span>
          <h1>Tasks</h1>
          <p>Plan and track work across your project.</p>
        </div>
        <button
          className={shared.primaryButton}
          disabled={!activeProjectId}
          onClick={() => setDialog({ task: null, editing: true })}
        >
          <Plus size={17} /> New task
        </button>
      </header>

      <TasksToolbar
        workspaces={workspaces}
        workspaceLoading={workspaceLoading}
        projects={projects}
        workspaceId={workspaceId}
        projectId={activeProjectId}
        projectWorkspaceId={projectWorkspaceId}
        search={search}
        priorityFilter={priorityFilter}
        onWorkspaceChange={(id) => {
          setWorkspaceId(id)
          setProjectWorkspaceId('')
          setError('')
        }}
        onProjectChange={(id) => {
          setProjectId(id)
          setError('')
        }}
        onSearchChange={setSearch}
        onPriorityChange={setPriorityFilter}
      />

      {error ? (
        <section className={styles.state} role="alert">
          <p>{error}</p>
          <button
            className={shared.secondaryButton}
            onClick={() => {
              setError('')
              setWorkspaceLoading(true)
              setReloadKey((value) => value + 1)
              setRevision((value) => value + 1)
            }}
          >
            Try again
          </button>
        </section>
      ) : workspaceLoading ? (
        <Loader label="Loading workspaces" />
      ) : !workspaces.length ? (
        <section className={styles.state}>
          <ListTodo size={26} />
          <h2>No workspaces yet</h2>
          <p>Create a workspace to start planning tasks.</p>
          <Link to="/workspaces">Go to workspaces</Link>
        </section>
      ) : !activeProjectId && projectWorkspaceId === workspaceId ? (
        <section className={styles.state}>
          <FolderKanban size={26} />
          <h2>No projects yet</h2>
          <p>Create a project to start adding tasks.</p>
          <Link to="/projects">Go to projects</Link>
        </section>
      ) : !activeProjectId || loadedTaskKey !== taskKey ? (
        <Loader label="Loading tasks" />
      ) : (
        <TasksBoard
          tasks={visibleTasks}
          onTaskClick={(task) => setDialog({ task, editing: false })}
        />
      )}
      {dialog?.task && !dialog.editing && (
          <TaskDetails
              task={dialog.task}
              workspaceId={workspaceId}
              projectId={activeProjectId}
              onClose={() => setDialog(null)}
              onEdit={() => setDialog({ ...dialog, editing: true })}
          />
      )}

      {dialog?.editing && (
        <TaskDialog
          key={dialog.task?.id ?? 'new'}
          task={dialog.task}
          workspaceId={workspaceId}
          projectId={activeProjectId}
          open
          onOpenChange={(open) => {
            if (!open) setDialog(null)
          }}
          onSave={save}
          onDelete={remove}
        />
      )}
    </main>
  )
}
