import type { TaskComment } from '@/features/tasks/types/task-comment.types.ts'
import type { FormEvent } from 'react'

import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { useAuth } from '@/features/auth/hooks/useAuth.ts'
import {
  deleteTaskComment,
  updateTaskComment,
} from '@/features/tasks/services/task-comments.service.ts'

import shared from '../../task-shared.module.css'
import { personName } from '../../utils/task.utils.ts'
import styles from './task-comments.module.css'

interface TaskCommentItemProps {
  comment: TaskComment
  workspaceId: string
  projectId: string
  onUpdated: (comment: TaskComment) => void
  onDeleted: (commentId: string) => void
}

export function TaskCommentItem({
  comment,
  workspaceId,
  projectId,
  onUpdated,
  onDeleted,
}: TaskCommentItemProps) {
  const { user } = useAuth()
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view')
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // The API enforces this too; here it only decides whether to show the actions.
  const isAuthor = user?.id === comment.userId

  function changeMode(next: typeof mode) {
    setError('')
    if (next === 'edit') setDraft(comment.content)
    setMode(next)
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const content = draft.trim()
    if (!content || busy) return
    if (content === comment.content) {
      changeMode('view')
      return
    }

    setBusy(true)
    setError('')
    try {
      onUpdated(
        await updateTaskComment(workspaceId, projectId, comment.taskId, comment.id, { content }),
      )
      setMode('view')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to update comment.')
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    setBusy(true)
    setError('')
    try {
      await deleteTaskComment(workspaceId, projectId, comment.taskId, comment.id)
      onDeleted(comment.id)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to delete comment.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className={styles.comment}>
      <div className={styles.commentHeader}>
        <strong>{personName(comment.user)}</strong>
        <time dateTime={comment.createdAt}>{new Date(comment.createdAt).toLocaleString()}</time>
      </div>

      {isAuthor && mode === 'edit' ? (
        <form className={styles.form} onSubmit={save}>
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={5000}
            rows={3}
            disabled={busy}
            aria-label="Edit comment"
            autoFocus
          />
          <div className={styles.editActions}>
            <button
              className={`${shared.secondaryButton} ${styles.smallButton}`}
              type="button"
              disabled={busy}
              onClick={() => changeMode('view')}
            >
              Cancel
            </button>
            <button
              className={`${shared.primaryButton} ${styles.smallButton}`}
              type="submit"
              disabled={!draft.trim() || busy}
            >
              {busy ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      ) : (
        <p className={styles.content}>{comment.content}</p>
      )}

      {isAuthor && mode === 'view' && (
        <div className={styles.commentActions}>
          <button type="button" aria-label="Edit comment" onClick={() => changeMode('edit')}>
            <Pencil size={13} /> Edit
          </button>
          <button
            type="button"
            className={styles.dangerAction}
            aria-label="Delete comment"
            onClick={() => changeMode('delete')}
          >
            <Trash2 size={13} /> Delete
          </button>
        </div>
      )}

      {isAuthor && mode === 'delete' && (
        <div className={styles.commentActions}>
          <span>Delete this comment?</span>
          <button
            type="button"
            className={styles.dangerAction}
            disabled={busy}
            onClick={() => void remove()}
          >
            {busy ? 'Deleting...' : 'Confirm delete'}
          </button>
          <button type="button" disabled={busy} onClick={() => changeMode('view')}>
            Cancel
          </button>
        </div>
      )}

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </article>
  )
}
