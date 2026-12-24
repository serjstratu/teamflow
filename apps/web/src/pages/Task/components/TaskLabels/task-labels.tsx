import type { TaskLabel } from '@/features/tasks/types/task.types.ts'
import type { CSSProperties } from 'react'

import styles from '../../tasks-page.module.css'

interface TaskLabelsProps {
  labels: TaskLabel[]
}

export function TaskLabels({ labels }: TaskLabelsProps) {
  if (!labels.length) return null

  return (
    <span className={styles.cardLabels}>
      {labels.map((label) => (
        <span
          key={label.id}
          className={styles.taskLabel}
          style={{ '--label-color': label.color } as CSSProperties}
        >
          {label.name}
        </span>
      ))}
    </span>
  )
}
