import type { Task } from '@/features/tasks/types/task.types.ts'

import { TaskColumn } from '@/pages/Task/components'

import { columns } from '../../constants/task.constants.ts'
import styles from '../../tasks-page.module.css'

interface TasksBoardProps {
  tasks: Task[]
  onTaskClick: (task: Task) => void
}

export function TasksBoard({ tasks, onTaskClick }: TasksBoardProps) {
  return (
    <section className={styles.board} aria-label="Task board">
      {columns.map(({ status, label, icon }) => {
        const columnTasks = tasks.filter((task) => task.status === status)

        return (
          <TaskColumn
            key={status}
            status={status}
            label={label}
            icon={icon}
            tasks={columnTasks}
            onTaskClick={onTaskClick}
          />
        )
      })}
    </section>
  )
}
