import { ref, computed } from 'vue'
import { db } from '../db'
import type { Habit } from '../types'

const habits = ref<Habit[]>([])
const activeHabitId = ref<number | null>(null)

export function useHabits() {
  const activeHabits = computed(() => habits.value.filter((h) => !h.archived))
  const activeHabit = computed(() =>
    habits.value.find((h) => h.id === activeHabitId.value) ?? null
  )

  async function loadHabits() {
    habits.value = await db.habits.toArray()
    if (activeHabitId.value === null && habits.value.length > 0) {
      activeHabitId.value = habits.value.find((h) => !h.archived)?.id ?? null
    }
  }

  async function addHabit(habit: Omit<Habit, 'id' | 'createdAt' | 'archived'>) {
    const id = await db.habits.add({
      ...habit,
      createdAt: new Date(),
      archived: false,
    })
    await loadHabits()
    activeHabitId.value = id as number
    return id
  }

  async function updateHabit(id: number, changes: Partial<Habit>) {
    await db.habits.update(id, changes)
    await loadHabits()
  }

  async function archiveHabit(id: number) {
    await db.habits.update(id, { archived: true, archivedAt: new Date() })
    await loadHabits()
    if (activeHabitId.value === id) {
      activeHabitId.value = activeHabits.value[0]?.id ?? null
    }
  }

  function setActiveHabit(id: number) {
    activeHabitId.value = id
  }

  return {
    habits,
    activeHabits,
    activeHabit,
    activeHabitId,
    loadHabits,
    addHabit,
    updateHabit,
    archiveHabit,
    setActiveHabit,
  }
}
