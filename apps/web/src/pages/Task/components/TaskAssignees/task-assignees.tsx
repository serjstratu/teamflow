import type { TaskAssignee } from '@/features/tasks/types/task.types.ts'

import { Avatar } from '@/shared/components'

import { personName } from '../../utils/task.utils.ts'
import styles from './task-assignees.module.css'
import {avatarUrl} from "@/utils/avatar-url.ts";

interface TaskAssigneesProps {
  assignees: TaskAssignee[]
}

export function TaskAssignees({ assignees }: TaskAssigneesProps) {
  if (!assignees.length) return null

  return (
    <span className={styles.cardMembers}>
      {assignees.map(({ user, isMain }) => (
        <span key={user.id} className={styles.person}>
          <span aria-hidden="true">
            <Avatar
              firstName={user.firstName}
              lastName={user.lastName}
              src={avatarUrl(user.avatar)}
              size="xs"
            />
          </span>

          {personName(user)}

          {isMain && <span className={styles.mainBadge}>Main</span>}
        </span>
      ))}
    </span>
  )
}
