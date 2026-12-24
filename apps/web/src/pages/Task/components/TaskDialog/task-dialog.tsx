import type {
  Task,
  TaskPerson,
  TaskPriority,
  TaskStatus,
} from '@/features/tasks/types/task.types.ts'
import type { WorkspaceLabel } from '@/features/workspaces/types/workspace-label.types.ts'
import type { FormEvent } from 'react'

import { Trash2, UserRound, UserRoundX } from 'lucide-react'
import { useEffect, useState } from 'react'

import { getAssignableMembers } from '@/features/tasks/services/tasks.service.ts'
import { getWorkspaceLabels } from '@/features/workspaces/services/workspaces.service.ts'
import { Dialog, Select } from '@/shared/components'

import { noMainAssignee, priorityOptions, statusOptions } from '../../constants/task.constants.ts'
import shared from '../../task-shared.module.css'
import { personName } from '../../utils/task.utils.ts'
import styles from './task-dialog.module.css'

interface TaskDialogProps {
  task: Task | null
  workspaceId: string
  projectId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (form: FormData) => Promise<void>
  onDelete: () => Promise<void>
}

export function TaskDialog({
  task,
  workspaceId,
  projectId,
  open,
  onOpenChange,
  onSave,
  onDelete,
}: TaskDialogProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [members, setMembers] = useState<TaskPerson[]>([])
  const [selected, setSelected] = useState<string[]>(
    () => task?.assignees.map((item) => item.userId) ?? [],
  )
  const [mainId, setMainId] = useState(
    () => task?.assignees.find((item) => item.isMain)?.userId ?? '',
  )
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? 'NOT_URGENT')
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? 'TODO')
  const [memberError, setMemberError] = useState('')
  const [membersLoading, setMembersLoading] = useState(true)
  const [memberRetry, setMemberRetry] = useState(0)

  const [labels, setLabels] = useState<WorkspaceLabel[]>([])
  const [labelsLoading, setLabelsLoading] = useState(true)
  const [labelsError, setLabelsError] = useState('')
  const [selectedLabels, setSelectedLabels] = useState<string[]>(
    () => task?.labels.map((label) => label.id) ?? [],
  )

  useEffect(() => {
    let active = true
    getAssignableMembers(workspaceId, projectId)
      .then(({ assignees }) => {
        if (active) setMembers(assignees)
      })
      .catch((cause: unknown) => {
        if (active)
          setMemberError(cause instanceof Error ? cause.message : 'Unable to load members.')
      })
      .finally(() => {
        if (active) setMembersLoading(false)
      })
    return () => {
      active = false
    }
  }, [workspaceId, projectId, memberRetry])

  useEffect(() => {
    let active = true

    getWorkspaceLabels(workspaceId)
      .then((result) => {
        if (active) setLabels(result)
      })
      .catch((cause: unknown) => {
        if (active) {
          setLabelsError(cause instanceof Error ? cause.message : 'Unable to load labels.')
        }
      })
      .finally(() => {
        if (active) setLabelsLoading(false)
      })

    return () => {
      active = false
    }
  }, [workspaceId])

  const unavailable = (task?.assignees ?? []).filter(
    (item) => !members.some((member) => member.id === item.userId),
  )
  const choices = [...members, ...unavailable.map((item) => item.user)]

  function toggleMember(id: string) {
    if (selected.includes(id)) {
      setSelected(selected.filter((value) => value !== id))
      if (mainId === id) setMainId('')
    } else {
      setSelected([...selected, id])
    }
  }

  function toggleLabel(label: WorkspaceLabel) {
    setSelectedLabels((current) => {
      if (current.includes(label.id)) return current.filter((id) => id !== label.id)
      // The API accepts only one TYPE label per task, so a new one replaces the previous one.
      const kept =
        label.category === 'TYPE'
          ? current.filter((id) => labels.find((item) => item.id === id)?.category !== 'TYPE')
          : current
      return [...kept, label.id]
    })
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
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={task ? 'Edit task' : 'Create a task'}
      description={
        task ? 'Update the task details and progress.' : 'Add a task to the selected project.'
      }
    >
      <form className={styles.form} onSubmit={submit}>
        <label>
          Title
          <input
            name="title"
            defaultValue={task?.title ?? ''}
            maxLength={200}
            required
            placeholder="What needs to be done?"
            disabled={busy}
          />
        </label>
        <label>
          Description{' '}
          <textarea
            name="description"
            defaultValue={task?.description ?? ''}
            maxLength={5000}
            rows={4}
            placeholder="Add details"
            disabled={busy}
          />
        </label>
        <label>
          Due date
          <input
            type="date"
            name="dueDate"
            defaultValue={task?.dueDate?.slice(0, 10) ?? ''}
            disabled={busy}
          />
        </label>
        <div className={styles.selectField}>
          <span>Priority</span>
          <Select<TaskPriority>
            name="priority"
            ariaLabel="Priority"
            value={priority}
            onChange={setPriority}
            options={priorityOptions}
            disabled={busy}
          />
        </div>
        <fieldset className={styles.memberField} disabled={busy || labelsLoading}>
          <legend>Labels</legend>

          {labelsLoading ? (
            <p role="status">Loading labels…</p>
          ) : labelsError ? (
            <p role="alert">{labelsError}</p>
          ) : labels.length ? (
            (['TYPE', 'AREA', 'DISCIPLINE'] as const).map((category) => {
              const categoryLabels = labels.filter((label) => label.category === category)

              if (!categoryLabels.length) return null

              return (
                <div key={category}>
                  <strong>{category}</strong>

                  <div className={styles.memberList}>
                    {categoryLabels.map((label) => (
                      <label key={label.id} className={styles.memberOption}>
                        <input
                          type="checkbox"
                          name="labelIds"
                          value={label.id}
                          checked={selectedLabels.includes(label.id)}
                          onChange={() => toggleLabel(label)}
                        />
                        <span>{label.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )
            })
          ) : (
            <p>No labels available in this workspace.</p>
          )}
        </fieldset>
        <fieldset className={styles.memberField} disabled={busy || membersLoading}>
          <legend>Assignees</legend>
          {membersLoading ? (
            <p role="status">Loading members…</p>
          ) : memberError ? (
            <p role="alert">
              {memberError}{' '}
              <button
                type="button"
                onClick={() => {
                  setMemberError('')
                  setMembersLoading(true)
                  setMemberRetry((value) => value + 1)
                }}
              >
                Retry
              </button>
            </p>
          ) : choices.length ? (
            <div className={styles.memberList}>
              {choices.map((person) => (
                <label key={person.id} className={styles.memberOption}>
                  <input
                    type="checkbox"
                    name="assignees"
                    value={person.id}
                    checked={selected.includes(person.id)}
                    disabled={
                      unavailable.some((item) => item.userId === person.id) &&
                      !selected.includes(person.id)
                    }
                    onChange={() => toggleMember(person.id)}
                  />
                  <span>
                    {personName(person)}{' '}
                    {unavailable.some((item) => item.userId === person.id) && '(unavailable)'}
                  </span>
                </label>
              ))}
            </div>
          ) : (
            <p>No members available for this project.</p>
          )}
        </fieldset>
        <div className={styles.selectField}>
          <span>Main assignee</span>
          <input type="hidden" name="mainAssigneeId" value={mainId} />
          <Select
            ariaLabel="Main assignee"
            value={mainId || noMainAssignee}
            onChange={(id) => setMainId(id === noMainAssignee ? '' : id)}
            disabled={busy || membersLoading || !selected.length}
            options={[
              { value: noMainAssignee, label: 'No main assignee', icon: UserRoundX },
              ...choices
                .filter((person) => selected.includes(person.id))
                .map((person) => ({
                  value: person.id,
                  label: personName(person),
                  icon: UserRound,
                })),
            ]}
          />
        </div>
        {task && (
          <div className={styles.selectField}>
            <span>Status</span>
            <Select<TaskStatus>
              name="status"
              ariaLabel="Status"
              value={status}
              onChange={setStatus}
              options={statusOptions}
              disabled={busy}
            />
          </div>
        )}
        {error && (
          <p className={styles.errorText} role="alert">
            {error}
          </p>
        )}
        {confirmDelete && (
          <p className={styles.errorText}>Delete this task? This removes it from the board.</p>
        )}
        <div className={shared.formActions}>
          {task && (
            <button
              className={shared.deleteButton}
              type="button"
              disabled={busy}
              onClick={() => (confirmDelete ? void remove() : setConfirmDelete(true))}
            >
              <Trash2 size={16} /> {confirmDelete ? 'Confirm delete' : 'Delete'}
            </button>
          )}
          <button
            className={shared.primaryButton}
            type="submit"
            disabled={
              busy ||
              membersLoading ||
              labelsLoading ||
              Boolean(memberError) ||
              Boolean(labelsError)
            }
          >
            {busy ? 'Saving…' : task ? 'Save changes' : 'Create task'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
