import type { Task, TaskPerson } from '@/features/tasks/types/task.types.ts'

export function personName(person: TaskPerson) {
  return `${person.firstName} ${person.lastName}`.trim() || person.username
}

export function formatDate(value: string) {
  return new Date(`${value.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function isOverdue(task: Task) {
  if (!task.dueDate || task.status === 'DONE') return false

  const now = new Date()
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

  return task.dueDate.slice(0, 10) < today
}
