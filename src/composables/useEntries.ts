import { ref } from 'vue'
import { db } from '../db'
import type { Entry } from '../types'

const entriesByHabit = ref<Map<number, Map<string, Entry>>>(new Map())

export function useEntries() {
  async function loadEntries(habitId: number) {
    const entries = await db.entries.where('habitId').equals(habitId).toArray()
    const dateMap = new Map<string, Entry>()
    for (const entry of entries) {
      dateMap.set(entry.date, entry)
    }
    entriesByHabit.value.set(habitId, dateMap)
    entriesByHabit.value = new Map(entriesByHabit.value)
  }

  function getEntry(habitId: number, date: string): Entry | undefined {
    return entriesByHabit.value.get(habitId)?.get(date)
  }

  async function logEntry(
    habitId: number,
    date: string,
    value: number | null,
    qualified: boolean,
    comment: string | null
  ): Promise<{ isNew: boolean }> {
    const existing = await db.entries
      .where('[habitId+date]')
      .equals([habitId, date])
      .first()

    if (existing) {
      await db.entries.update(existing.id!, { value, qualified, comment })
      await loadEntries(habitId)
      return { isNew: false }
    } else {
      await db.entries.add({ habitId, date, value, qualified, comment })
      await loadEntries(habitId)
      return { isNew: true }
    }
  }

  async function deleteEntry(habitId: number, date: string) {
    const existing = await db.entries
      .where('[habitId+date]')
      .equals([habitId, date])
      .first()
    if (existing) {
      await db.entries.delete(existing.id!)
      await loadEntries(habitId)
    }
  }

  function computeStreaks(habitId: number): { current: number; longest: number } {
    const dateMap = entriesByHabit.value.get(habitId)
    if (!dateMap) return { current: 0, longest: 0 }

    const qualifiedDates = new Set<string>()
    for (const [date, entry] of dateMap) {
      if (entry.qualified) qualifiedDates.add(date)
    }

    if (qualifiedDates.size === 0) return { current: 0, longest: 0 }

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    let current = 0
    const d = new Date(today)
    while (true) {
      const key = formatDate(d)
      if (qualifiedDates.has(key)) {
        current++
        d.setDate(d.getDate() - 1)
      } else {
        break
      }
    }

    const sorted = Array.from(qualifiedDates).sort()
    let longest = 1
    let streak = 1
    for (let i = 1; i < sorted.length; i++) {
      const prev = new Date(sorted[i - 1])
      const curr = new Date(sorted[i])
      const diff = (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24)
      if (diff === 1) {
        streak++
        if (streak > longest) longest = streak
      } else {
        streak = 1
      }
    }

    return { current, longest }
  }

  return {
    entriesByHabit,
    loadEntries,
    getEntry,
    logEntry,
    deleteEntry,
    computeStreaks,
  }
}

function formatDate(d: Date): string {
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
