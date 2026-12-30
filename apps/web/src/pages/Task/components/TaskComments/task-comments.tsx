import { useEffect, useState } from 'react'

import { getTaskComments } from '@/features/tasks/services/task-comments.service.ts'
import type { TaskComment } from '@/features/tasks/types/task-comment.types.ts'

import { createTaskComment } from '@/features/tasks/services/task-comments.service.ts'
import { Send } from 'lucide-react'

import shared from '../../task-shared.module.css'
import { TaskCommentItem } from './task-comment-item.tsx'
import styles from './task-comments.module.css'

interface TaskCommentsProps {
    workspaceId: string
    projectId: string
    taskId: string
}

export function TaskComments({ workspaceId, projectId, taskId }: TaskCommentsProps) {
    const [comments, setComments] = useState<TaskComment[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const [content, setContent] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [submitError, setSubmitError] = useState('')

    useEffect(() => {
        let active = true

        setLoading(true)
        setError('')

        getTaskComments(workspaceId, projectId, taskId)
            .then((list) => {
                if (active) setComments(list)
            })
            .catch((cause: unknown) => {
                if (!active) return

                setError(
                    cause instanceof Error
                        ? cause.message
                        : 'Unable to load comments.',
                )
            })
            .finally(() => {
                if (active) setLoading(false)
            })

        return () => {
            active = false
        }
    }, [workspaceId, projectId, taskId])

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()

        const value = content.trim()

        if (!value || submitting) return

        try {
            setSubmitting(true)
            setSubmitError('')

            const comment = await createTaskComment(
                workspaceId,
                projectId,
                taskId,
                { content: value },
            )

            setComments((current) => [...current, comment])
            setContent('')
            setError('')
        } catch (cause: unknown) {
            setSubmitError(
                cause instanceof Error
                    ? cause.message
                    : 'Unable to create comment.',
            )
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <section className={styles.comments}>
            <h3>Comments</h3>

            <form className={styles.form} onSubmit={handleSubmit}>
              <textarea
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  placeholder="Write a comment..."
                  maxLength={5000}
                  rows={3}
                  disabled={submitting}
                  aria-label="Comment"
              />

                <div className={styles.formActions}>
                    <span>{content.length}/5000</span>

                    <button
                        className={`${shared.primaryButton} ${styles.smallButton}`}
                        type="submit"
                        disabled={!content.trim() || submitting}
                    >
                        <Send size={14} />
                        {submitting ? 'Sending...' : 'Send'}
                    </button>
                </div>

                {submitError && (
                    <p className={styles.error} role="alert">
                        {submitError}
                    </p>
                )}
            </form>

            {loading ? (
                <p className={styles.message}>Loading comments...</p>
            ) : error ? (
                <p className={styles.error} role="alert">
                    {error}
                </p>
            ) : comments.length === 0 ? (
                <p className={styles.message}>No comments yet.</p>
            ) : (
                <div className={styles.list}>
                    {comments.map((comment) => (
                        <TaskCommentItem
                            key={comment.id}
                            comment={comment}
                            workspaceId={workspaceId}
                            projectId={projectId}
                            onUpdated={(updated) =>
                                setComments((current) =>
                                    current.map((item) => (item.id === updated.id ? updated : item)),
                                )
                            }
                            onDeleted={(commentId) =>
                                setComments((current) =>
                                    current.filter((item) => item.id !== commentId),
                                )
                            }
                        />
                    ))}
                </div>
            )}
        </section>
    )
}
