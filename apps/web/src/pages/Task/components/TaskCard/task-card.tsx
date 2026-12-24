import type { Task } from '@/features/tasks/types/task.types.ts'

import { CalendarDays } from 'lucide-react'

import { TaskAssignees, TaskLabels } from '@/pages/Task/components'

import { priorities } from '../../constants/task.constants.ts'
import { formatDate, isOverdue } from '../../utils/task.utils.ts'
import styles from './task-card.module.css'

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

      <TaskAssignees assignees={task.assignees} />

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
