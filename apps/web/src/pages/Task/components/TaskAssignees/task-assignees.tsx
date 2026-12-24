import type { TaskAssignee } from '@/features/tasks/types/task.types.ts'

import { personName } from '../../utils/task.utils.ts'
import styles from './task-assignees.module.css'

interface TaskAssigneesProps {
  assignees: TaskAssignee[]
}

export function TaskAssignees({ assignees }: TaskAssigneesProps) {
  if (!assignees.length) return null

  return (
    <span className={styles.cardMembers}>
      {assignees.map(({ user, isMain }) => (
        <span key={user.id} className={styles.person}>
          <span className={styles.avatar} aria-hidden="true">
            {(user.firstName[0] ?? '') + (user.lastName[0] ?? '')}
          </span>

          {personName(user)}

          {isMain && <span className={styles.mainBadge}>Main</span>}
        </span>
      ))}
    </span>
  )
}
