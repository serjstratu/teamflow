import type { Task } from '@/features/tasks/types/task.types.ts'

import { Pencil } from 'lucide-react'

import {TaskAssignees, TaskComments, TaskLabels} from '@/pages/Task/components'
import { Dialog } from '@/shared/components'

import { columns, priorities } from '../../constants/task.constants.ts'
import shared from '../../task-shared.module.css'
import { formatDate, isOverdue } from '../../utils/task.utils.ts'
import styles from './task-details.module.css'

interface TaskDetailsProps {
  task: Task
  workspaceId: string
  projectId: string
  onClose: () => void
  onEdit: () => void
}

export function TaskDetails({ task, workspaceId, projectId, onClose, onEdit }: TaskDetailsProps) {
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
            <strong className={isOverdue(task) ? styles.overdue : undefined}>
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
            <TaskAssignees assignees={task.assignees} />
          ) : (
            <p className={styles.detailDescription}>No assignees.</p>
          )}
        </section>

        <>
          <TaskComments
              workspaceId={workspaceId}
              projectId={projectId}
              taskId={task.id}
          />
        </>

        <div className={shared.formActions}>
          <button className={shared.primaryButton} type="button" onClick={onEdit}>
            <Pencil size={16} />
            Edit task
          </button>
        </div>
      </div>
    </Dialog>
  )
}
