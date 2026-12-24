import type { Task } from '@/features/tasks/types/task.types.ts'

import { CalendarDays } from 'lucide-react'

import { TaskLabels } from '@/pages/Task/components'

import { priorities } from '../../constants/task.constants.ts'
import styles from '../../tasks-page.module.css'
import { formatDate, isOverdue, personName } from '../../utils/task.utils.ts'

interface TaskCardProps {
  task: Task
  onClick: (task: Task) => void
}

export function TaskCard({ task, onClick }: TaskCardProps) {
  const priorityLabel = priorities.find((item) => item.value === task.priority)?.label

  return (
    <button type="button" className={styles.taskCard} onClick={() => onClick(task)}>
      <span className={`${styles.priority} ${styles[task.priority]}`}>{priorityLabel}</span>

      <strong>{task.title}</strong>

      <TaskLabels labels={task.labels} />

      {task.description && <span className={styles.description}>{task.description}</span>}

      {task.dueDate && (
        <span className={`${styles.dueDate} ${isOverdue(task) ? styles.overdue : ''}`}>
          <CalendarDays size={14} />
          Due {formatDate(task.dueDate)}
        </span>
      )}

      {!!task.assignees?.length && (
        <span className={styles.cardMembers}>
          {task.assignees.map(({ user, isMain }) => (
            <span key={user.id} className={styles.person}>
              <span className={styles.avatar} aria-hidden="true">
                {(user.firstName[0] ?? '') + (user.lastName[0] ?? '')}
              </span>

              {personName(user)}

              {isMain && <span className={styles.mainBadge}>Main</span>}
            </span>
          ))}
        </span>
      )}

      <span className={styles.cardDate}>
        Updated{' '}
        {new Date(task.updatedAt).toLocaleDateString('en', {
          month: 'short',
          day: 'numeric',
        })}
      </span>
    </button>
  )
}
