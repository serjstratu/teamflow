export type WorkspaceLabelCategory = 'TYPE' | 'AREA' | 'DISCIPLINE'

export interface WorkspaceLabel {
    id: string
    name: string
    color: string
    category: WorkspaceLabelCategory
}