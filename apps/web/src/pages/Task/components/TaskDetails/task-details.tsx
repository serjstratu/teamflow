import type { Task } from '@/features/tasks/types/task.types.ts'

import { Pencil } from 'lucide-react'

import { TaskLabels } from '@/pages/Task/components'
import { Dialog } from '@/shared/components'

import { columns, priorities } from '../../constants/task.constants.ts'
import styles from '../../tasks-page.module.css'
import { formatDate, isOverdue, personName } from '../../utils/task.utils.ts'

interface TaskDetailsProps {
  task: Task
  onClose: () => void
  onEdit: () => void
}

export function TaskDetails({ task, onClose, onEdit }: TaskDetailsProps) {
  const statusLabel = columns.find((column) => column.status === task.status)?.label

  const priorityLabel = priorities.find((priority) => priority.value === task.priority)?.label

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={task.title}
      description="Task details"
    >
      <div className={styles.details}>
        <div className={styles.detailGrid}>
          <div>
            <span>Status</span>
            <strong>{statusLabel}</strong>
          </div>

          <div>
            <span>Priority</span>
            <strong>{priorityLabel}</strong>
          </div>

          <div>
            <span>Due date</span>
            <strong className={isOverdue(task) ? styles.errorText : undefined}>
              {task.dueDate ? formatDate(task.dueDate) : 'No due date'}
            </strong>
          </div>
        </div>

        {task.labels.length > 0 && (
          <section>
            <h3>Labels</h3>
            <TaskLabels labels={task.labels} />
          </section>
        )}

        <section>
          <h3>Description</h3>
          <p className={styles.detailDescription}>{task.description || 'No description added.'}</p>
        </section>

        <section>
          <h3>Assignees</h3>

          {task.assignees.length ? (
            <div className={styles.cardMembers}>
              {task.assignees.map(({ user, isMain }) => (
                <span key={user.id} className={styles.person}>
                  <span className={styles.avatar} aria-hidden="true">
                    {(user.firstName[0] ?? '') + (user.lastName[0] ?? '')}
                  </span>

                  {personName(user)}

                  {isMain && <span className={styles.mainBadge}>Main</span>}
                </span>
              ))}
            </div>
          ) : (
            <p className={styles.detailDescription}>No assignees.</p>
          )}
        </section>

        <div className={styles.formActions}>
          <button className={styles.primaryButton} type="button" onClick={onEdit}>
            <Pencil size={16} />
            Edit task
          </button>
        </div>
      </div>
    </Dialog>
  )
}
