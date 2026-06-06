export interface Habit {
  id?: number
  remoteId?: number
  name: string
  ruleText: string
  thresholdValue: number | null
  thresholdUnit: string | null
  colour: string
  createdAt: Date
  archived: boolean
  archivedAt?: Date | null
  updatedAt?: Date
}

export interface Entry {
  id?: number
  remoteId?: number
  habitId: number
  date: string // YYYY-MM-DD
  value: number | null
  qualified: boolean
  comment: string | null
  updatedAt?: Date
}
