import type { Task, TaskStatus } from '@/features/tasks/types/task.types.ts'

import styles from '../../tasks-page.module.css'
import { TaskCard } from '../TaskCard/task-card.tsx'

interface TaskColumnProps {
  status: TaskStatus
  label: string
  icon: React.ElementType
  tasks: Task[]
  onTaskClick: (task: Task) => void
}

export function TaskColumn({ status, label, icon: Icon, tasks, onTaskClick }: TaskColumnProps) {
  return (
    <section className={styles.column} aria-label={label}>
      <header className={styles.columnHeader}>
        <span className={`${styles.statusIcon} ${styles[status]}`}>
          <Icon size={17} />
        </span>

        <h2>{label}</h2>

        <span className={styles.count}>{tasks.length}</span>
      </header>

      <div className={styles.cards}>
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} onClick={onTaskClick} />
        ))}

        {!tasks.length && <p className={styles.columnEmpty}>No tasks here</p>}
      </div>
    </section>
  )
}
