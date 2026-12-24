import type { TaskPriority } from '@/features/tasks/types/task.types.ts'

import { AlertCircle, CheckCircle2, Circle, Clock3, Flag } from 'lucide-react'

export const columns = [
  { status: 'TODO', label: 'To do', icon: Circle },
  { status: 'IN_PROGRESS', label: 'In progress', icon: Clock3 },
  { status: 'DONE', label: 'Done', icon: CheckCircle2 },
] as const

export const priorities: {
  value: TaskPriority
  label: string
}[] = [
  { value: 'NOT_URGENT', label: 'Not urgent' },
  { value: 'IMPORTANT', label: 'Important' },
  { value: 'URGENT', label: 'Urgent' },
]

export const priorityOptions = priorities.map((item) => ({
  ...item,
  icon: item.value === 'URGENT' ? AlertCircle : item.value === 'IMPORTANT' ? Flag : Circle,
  color: `var(--color-${
    item.value === 'URGENT' ? 'danger' : item.value === 'IMPORTANT' ? 'warning' : 'text-muted'
  })`,
}))

export const statusOptions = columns.map((column) => ({
  value: column.status,
  label: column.label,
  icon: column.icon,
}))

export const noMainAssignee = '__none__'
