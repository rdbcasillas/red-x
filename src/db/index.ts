import Dexie, { type Table } from 'dexie'
import type { Habit, Entry } from '../types'

class StreakCalDB extends Dexie {
  habits!: Table<Habit>
  entries!: Table<Entry>

  constructor() {
    super('streak-cal')
    this.version(1).stores({
      habits: '++id, name, archived',
      entries: '++id, habitId, date, [habitId+date]',
    })
    this.version(2).stores({
      habits: '++id, name, archived, remoteId',
      entries: '++id, habitId, date, [habitId+date], remoteId',
    })
  }
}

export const db = new StreakCalDB()
