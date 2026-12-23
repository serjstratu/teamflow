import type { FormEvent } from 'react'
import type { Project } from '@/types'
import type { Task, TaskPerson, TaskPriority, TaskStatus } from '../features/tasks/types/task.types'
import type { WorkspaceListItem } from '../features/workspaces/types/workspace.types'

import { AlertCircle, Building2, CalendarDays, CheckCircle2, Circle, Clock3, Flag, FolderKanban, ListTodo, Pencil, Plus, Search, Trash2, UserRound, UserRoundX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { getProjects } from '../features/projects/services/projects.service'
import { createTask, deleteTask, getAssignableMembers, getTasks, updateTask } from '../features/tasks/services/tasks.service'
import { getWorkspaces } from '../features/workspaces/services/workspaces.service'
import { Dialog, Loader, Select } from '@/shared/components'
import styles from './tasks-page.module.css'

const columns = [
  { status: 'TODO', label: 'To do', icon: Circle },
  { status: 'IN_PROGRESS', label: 'In progress', icon: Clock3 },
  { status: 'DONE', label: 'Done', icon: CheckCircle2 },
] as const

const priorities: { value: TaskPriority; label: string }[] = [
  { value: 'NOT_URGENT', label: 'Not urgent' },
  { value: 'IMPORTANT', label: 'Important' },
  { value: 'URGENT', label: 'Urgent' },
]
const priorityOptions = priorities.map((item) => ({
  ...item,
  icon: item.value === 'URGENT' ? AlertCircle : item.value === 'IMPORTANT' ? Flag : Circle,
  color: `var(--color-${item.value === 'URGENT' ? 'danger' : item.value === 'IMPORTANT' ? 'warning' : 'text-muted'})`,
}))
const statusOptions = columns.map((column) => ({ value: column.status, label: column.label, icon: column.icon }))
const noMainAssignee = '__none__'

function personName(person: TaskPerson) {
  return `${person.firstName} ${person.lastName}`.trim() || person.username
}

function formatDate(value: string) {
  return new Date(`${value.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en', {
    timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric',
  })
}

function isOverdue(task: Task) {
  if (!task.dueDate || task.status === 'DONE') return false
  const now = new Date()
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  return task.dueDate.slice(0, 10) < today
}

function TaskDetails({ task, onClose, onEdit }: { task: Task; onClose: () => void; onEdit: () => void }) {
  return <Dialog open onOpenChange={(open) => { if (!open) onClose() }} title={task.title} description="Task details">
    <div className={styles.details}>
      <div className={styles.detailGrid}>
        <div><span>Status</span><strong>{columns.find((column) => column.status === task.status)?.label}</strong></div>
        <div><span>Priority</span><strong>{priorities.find((priority) => priority.value === task.priority)?.label}</strong></div>
        <div><span>Due date</span><strong className={isOverdue(task) ? styles.errorText : undefined}>{task.dueDate ? formatDate(task.dueDate) : 'No due date'}</strong></div>
      </div>
      <section><h3>Description</h3><p className={styles.detailDescription}>{task.description || 'No description added.'}</p></section>
      <section><h3>Assignees</h3>
        {task.assignees.length ? <div className={styles.cardMembers}>{task.assignees.map(({ user, isMain }) =>
          <span key={user.id} className={styles.person}><span className={styles.avatar} aria-hidden="true">{(user.firstName[0] ?? '') + (user.lastName[0] ?? '')}</span>
            {personName(user)}{isMain && <span className={styles.mainBadge}>Main</span>}</span>)}</div>
          : <p className={styles.detailDescription}>No assignees.</p>}
      </section>
      <div className={styles.formActions}><button className={styles.primaryButton} type="button" onClick={onEdit}><Pencil size={16} /> Edit task</button></div>
    </div>
  </Dialog>
}

function TaskDialog({ task, workspaceId, projectId, open, onOpenChange, onSave, onDelete }: {
  task: Task | null
  workspaceId: string
  projectId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (form: FormData) => Promise<void>
  onDelete: () => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [members, setMembers] = useState<TaskPerson[]>([])
  const [selected, setSelected] = useState<string[]>(() => task?.assignees.map((item) => item.userId) ?? [])
  const [mainId, setMainId] = useState(() => task?.assignees.find((item) => item.isMain)?.userId ?? '')
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? 'NOT_URGENT')
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? 'TODO')
  const [memberError, setMemberError] = useState('')
  const [membersLoading, setMembersLoading] = useState(true)
  const [memberRetry, setMemberRetry] = useState(0)

  useEffect(() => {
    let active = true
    getAssignableMembers(workspaceId, projectId).then(({ assignees }) => {
      if (active) setMembers(assignees)
    }).catch((cause: unknown) => {
      if (active) setMemberError(cause instanceof Error ? cause.message : 'Unable to load members.')
    }).finally(() => { if (active) setMembersLoading(false) })
    return () => { active = false }
  }, [workspaceId, projectId, memberRetry])

  const unavailable = (task?.assignees ?? []).filter((item) => !members.some((member) => member.id === item.userId))
  const choices = [...members, ...unavailable.map((item) => item.user)]

  function toggleMember(id: string) {
    if (selected.includes(id)) {
      setSelected(selected.filter((value) => value !== id))
      if (mainId === id) setMainId('')
    } else {
      setSelected([...selected, id])
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      await onSave(form)
      onOpenChange(false)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to save task.')
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    setBusy(true)
    setError('')
    try {
      await onDelete()
      onOpenChange(false)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to delete task.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={task ? 'Edit task' : 'Create a task'}
      description={task ? 'Update the task details and progress.' : 'Add a task to the selected project.'}>
      <form className={styles.form} onSubmit={submit}>
        <label>Title<input name="title" defaultValue={task?.title ?? ''} maxLength={200} required placeholder="What needs to be done?" disabled={busy} /></label>
        <label>Description <textarea name="description" defaultValue={task?.description ?? ''} maxLength={5000} rows={4} placeholder="Add details" disabled={busy} /></label>
        <label>Due date<input type="date" name="dueDate" defaultValue={task?.dueDate?.slice(0, 10) ?? ''} disabled={busy} /></label>
        <div className={styles.selectField}><span>Priority</span>
          <Select<TaskPriority> name="priority" ariaLabel="Priority" value={priority} onChange={setPriority} options={priorityOptions} disabled={busy} />
        </div>
        <fieldset className={styles.memberField} disabled={busy || membersLoading}>
          <legend>Assignees</legend>
          {membersLoading ? <p role="status">Loading members…</p> : memberError ? <p role="alert">{memberError}
            {' '}<button type="button" onClick={() => { setMemberError(''); setMembersLoading(true); setMemberRetry((value) => value + 1) }}>Retry</button>
          </p> : choices.length ? <div className={styles.memberList}>
            {choices.map((person) => <label key={person.id} className={styles.memberOption}>
              <input type="checkbox" name="assignees" value={person.id} checked={selected.includes(person.id)}
                disabled={unavailable.some((item) => item.userId === person.id) && !selected.includes(person.id)}
                onChange={() => toggleMember(person.id)} />
              <span>{personName(person)} {unavailable.some((item) => item.userId === person.id) && '(unavailable)'}</span>
            </label>)}
          </div> : <p>No members available for this project.</p>}
        </fieldset>
        <div className={styles.selectField}><span>Main assignee</span>
          <input type="hidden" name="mainAssigneeId" value={mainId} />
          <Select ariaLabel="Main assignee" value={mainId || noMainAssignee}
            onChange={(id) => setMainId(id === noMainAssignee ? '' : id)} disabled={busy || membersLoading || !selected.length}
            options={[
              { value: noMainAssignee, label: 'No main assignee', icon: UserRoundX },
              ...choices.filter((person) => selected.includes(person.id)).map((person) => ({ value: person.id, label: personName(person), icon: UserRound })),
            ]} />
        </div>
        {task && <div className={styles.selectField}><span>Status</span>
          <Select<TaskStatus> name="status" ariaLabel="Status" value={status} onChange={setStatus} options={statusOptions} disabled={busy} />
        </div>}
        {error && <p className={styles.errorText} role="alert">{error}</p>}
        {confirmDelete && <p className={styles.errorText}>Delete this task? This removes it from the board.</p>}
        <div className={styles.formActions}>
          {task && <button className={styles.deleteButton} type="button" disabled={busy}
            onClick={() => confirmDelete ? void remove() : setConfirmDelete(true)}>
            <Trash2 size={16} /> {confirmDelete ? 'Confirm delete' : 'Delete'}
          </button>}
          <button className={styles.primaryButton} type="submit" disabled={busy || membersLoading || Boolean(memberError)}>{busy ? 'Saving…' : task ? 'Save changes' : 'Create task'}</button>
        </div>
      </form>
    </Dialog>
  )
}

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
    getWorkspaces().then(({ workspaces: list }) => {
      if (!active) return
      setWorkspaces(list)
      setWorkspaceId((current) => current || list[0]?.id || '')
      setError('')
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Unable to load workspaces.')
    }).finally(() => { if (active) setWorkspaceLoading(false) })
    return () => { active = false }
  }, [reloadKey])

  useEffect(() => {
    if (!workspaceId) return
    let active = true
    getProjects(workspaceId).then(({ projects: list }) => {
      if (!active) return
      setProjects(list)
      setProjectId((current) => list.some((project) => project.id === current) ? current : list[0]?.id ?? '')
      setProjectWorkspaceId(workspaceId)
      setError('')
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Unable to load projects.')
    })
    return () => { active = false }
  }, [workspaceId, reloadKey])

  const activeProjectId = projectWorkspaceId === workspaceId ? projectId : ''
  const taskKey = activeProjectId ? `${workspaceId}:${activeProjectId}:${revision}` : ''
  useEffect(() => {
    if (!activeProjectId) return
    let active = true
    getTasks(workspaceId, activeProjectId).then((list) => {
      if (!active) return
      setTasks(list)
      setLoadedTaskKey(taskKey)
      setError('')
    }).catch((cause: unknown) => {
      if (!active) return
      setError(cause instanceof Error ? cause.message : 'Unable to load tasks.')
      setLoadedTaskKey(taskKey)
    })
    return () => { active = false }
  }, [workspaceId, activeProjectId, taskKey])

  const visibleTasks = tasks.filter((task) =>
    (priorityFilter === 'ALL' || task.priority === priorityFilter) &&
    `${task.title} ${task.description ?? ''}`.toLowerCase().includes(search.trim().toLowerCase()))

  async function save(form: FormData) {
    const title = String(form.get('title') ?? '').trim()
    const description = String(form.get('description') ?? '').trim()
    const priority = String(form.get('priority')) as TaskPriority
    const assignees = form.getAll('assignees').map(String)
    const mainAssigneeId = String(form.get('mainAssigneeId') ?? '') || null
    const dueDate = String(form.get('dueDate') ?? '') || null
    if (!title) throw new Error('Enter a task title.')
    if (dialog?.task) {
      await updateTask(workspaceId, activeProjectId, dialog.task.id, {
        title, description: description || null, priority, assignees, mainAssigneeId, dueDate, status: String(form.get('status')) as TaskStatus,
      })
      toast.success('Task updated')
    } else {
      await createTask(workspaceId, activeProjectId, { title, ...(description ? { description } : {}), priority, assignees, mainAssigneeId, ...(dueDate ? { dueDate } : {}) })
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
        <div><span className={styles.eyebrow}>PROJECT WORK</span><h1>Tasks</h1><p>Plan and track work across your project.</p></div>
        <button className={styles.primaryButton} disabled={!activeProjectId} onClick={() => setDialog({ task: null, editing: true })}>
          <Plus size={17} /> New task
        </button>
      </header>

      <section className={styles.toolbar} aria-label="Task controls">
        <Select ariaLabel="Workspace" value={workspaceId} disabled={workspaceLoading || !workspaces.length}
          placeholder="No workspaces" onChange={(id) => { setWorkspaceId(id); setProjectWorkspaceId(''); setError('') }}
          options={workspaces.map((workspace) => ({ value: workspace.id, label: workspace.name, icon: Building2 }))} />
        <Select ariaLabel="Project" value={activeProjectId} disabled={!activeProjectId} placeholder="Select project"
          onChange={(id) => { setProjectId(id); setError('') }}
          options={projectWorkspaceId === workspaceId ? projects.map((project) => ({ value: project.id, label: project.name, icon: FolderKanban })) : []} />
        <div className={styles.filters}>
          <label className={styles.search}><Search size={16} /><span className={styles.srOnly}>Search tasks</span>
            <input placeholder="Search tasks" value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <Select ariaLabel="Filter by priority" value={priorityFilter} onChange={setPriorityFilter}
            options={[{ value: 'ALL', label: 'All priorities', icon: Flag }, ...priorityOptions]} />
        </div>
      </section>

      {error ? <section className={styles.state} role="alert"><p>{error}</p>
        <button className={styles.secondaryButton} onClick={() => { setError(''); setWorkspaceLoading(true); setReloadKey((value) => value + 1); setRevision((value) => value + 1) }}>Try again</button>
      </section> : workspaceLoading ? <Loader label="Loading workspaces" />
        : !workspaces.length ? <section className={styles.state}><ListTodo size={26} /><h2>No workspaces yet</h2><p>Create a workspace to start planning tasks.</p><Link to="/workspaces">Go to workspaces</Link></section>
        : !activeProjectId && projectWorkspaceId === workspaceId ? <section className={styles.state}><FolderKanban size={26} /><h2>No projects yet</h2><p>Create a project to start adding tasks.</p><Link to="/projects">Go to projects</Link></section>
        : !activeProjectId || loadedTaskKey !== taskKey ? <Loader label="Loading tasks" />
        : <section className={styles.board} aria-label="Task board">
          {columns.map(({ status, label, icon: Icon }) => {
            const items = visibleTasks.filter((task) => task.status === status)
            return <section key={status} className={styles.column} aria-label={label}>
              <header className={styles.columnHeader}><span className={`${styles.statusIcon} ${styles[status]}`}><Icon size={17} /></span>
                <h2>{label}</h2><span className={styles.count}>{items.length}</span></header>
              <div className={styles.cards}>
                {items.map((task) => <button key={task.id} className={styles.taskCard} onClick={() => setDialog({ task, editing: false })}>
                  <span className={`${styles.priority} ${styles[task.priority]}`}>{priorities.find((item) => item.value === task.priority)?.label}</span>
                  <strong>{task.title}</strong>
                  {task.description && <span className={styles.description}>{task.description}</span>}
                  {task.dueDate && <span className={`${styles.dueDate} ${isOverdue(task) ? styles.overdue : ''}`}>
                    <CalendarDays size={14} /> Due {formatDate(task.dueDate)}
                  </span>}
                  {!!task.assignees?.length && <span className={styles.cardMembers}>
                    {task.assignees.map(({ user, isMain }) => <span key={user.id} className={styles.person}>
                      <span className={styles.avatar} aria-hidden="true">{(user.firstName[0] ?? '') + (user.lastName[0] ?? '')}</span>
                      {personName(user)}{isMain && <span className={styles.mainBadge}>Main</span>}
                    </span>)}
                  </span>}
                  <span className={styles.cardDate}>Updated {new Date(task.updatedAt).toLocaleDateString('en', { month: 'short', day: 'numeric' })}</span>
                </button>)}
                {!items.length && <p className={styles.columnEmpty}>No tasks here</p>}
              </div>
            </section>
          })}
        </section>}
      {dialog?.task && !dialog.editing && <TaskDetails task={dialog.task} onClose={() => setDialog(null)}
        onEdit={() => setDialog({ ...dialog, editing: true })} />}
      {dialog?.editing && <TaskDialog key={dialog.task?.id ?? 'new'} task={dialog.task} workspaceId={workspaceId} projectId={activeProjectId} open onOpenChange={(open) => { if (!open) setDialog(null) }} onSave={save} onDelete={remove} />}
    </main>
  )
}
