import { db } from './index'
import { supabase } from './supabase'
import type { Habit, Entry } from '../types'

async function getUserId(): Promise<string> {
  const { data } = await supabase.auth.getUser()
  if (!data.user) throw new Error('Not authenticated')
  return data.user.id
}

export async function pushHabitsToRemote() {
  const userId = await getUserId()
  const habits = await db.habits.toArray()

  for (const habit of habits) {
    const remoteData = {
      user_id: userId,
      name: habit.name,
      rule_text: habit.ruleText,
      threshold_value: habit.thresholdValue,
      threshold_unit: habit.thresholdUnit,
      colour: habit.colour,
      created_at: habit.createdAt.toISOString(),
      archived: habit.archived,
      archived_at: habit.archivedAt?.toISOString() ?? null,
      updated_at: new Date().toISOString(),
    }

    if (habit.remoteId) {
      await supabase.from('habits').update(remoteData).eq('id', habit.remoteId)
    } else {
      const { data } = await supabase
        .from('habits')
        .insert(remoteData)
        .select('id')
        .single()
      if (data) {
        await db.habits.update(habit.id!, { remoteId: data.id })
      }
    }
  }
}

export async function pushEntriesToRemote() {
  const userId = await getUserId()
  const habits = await db.habits.toArray()
  const entries = await db.entries.toArray()

  for (const entry of entries) {
    const habit = habits.find((h) => h.id === entry.habitId)
    if (!habit?.remoteId) continue

    const remoteData = {
      user_id: userId,
      habit_id: habit.remoteId,
      date: entry.date,
      value: entry.value,
      qualified: entry.qualified,
      comment: entry.comment,
      updated_at: new Date().toISOString(),
    }

    if (entry.remoteId) {
      await supabase.from('entries').update(remoteData).eq('id', entry.remoteId)
    } else {
      const { data } = await supabase
        .from('entries')
        .upsert(remoteData, { onConflict: 'habit_id,date' })
        .select('id')
        .single()
      if (data) {
        await db.entries.update(entry.id!, { remoteId: data.id })
      }
    }
  }
}

export async function pullFromRemote() {
  const userId = await getUserId()

  const { data: remoteHabits } = await supabase
    .from('habits')
    .select('*')
    .eq('user_id', userId)

  if (!remoteHabits) return

  const localHabits = await db.habits.toArray()
  const localByRemoteId = new Map(
    localHabits.filter((h) => h.remoteId).map((h) => [h.remoteId, h])
  )

  for (const rh of remoteHabits) {
    const local = localByRemoteId.get(rh.id)
    const habitData: Omit<Habit, 'id'> = {
      name: rh.name,
      ruleText: rh.rule_text,
      thresholdValue: rh.threshold_value,
      thresholdUnit: rh.threshold_unit,
      colour: rh.colour,
      createdAt: new Date(rh.created_at),
      archived: rh.archived,
      archivedAt: rh.archived_at ? new Date(rh.archived_at) : null,
      remoteId: rh.id,
    }

    let localHabitId: number
    if (local) {
      const remoteUpdated = new Date(rh.updated_at).getTime()
      const localUpdated = local.updatedAt?.getTime() ?? 0
      if (remoteUpdated > localUpdated) {
        await db.habits.update(local.id!, { ...habitData, updatedAt: new Date(rh.updated_at) })
      }
      localHabitId = local.id!
    } else {
      localHabitId = (await db.habits.add(habitData)) as number
    }

    const { data: remoteEntries } = await supabase
      .from('entries')
      .select('*')
      .eq('habit_id', rh.id)

    if (!remoteEntries) continue

    const localEntries = await db.entries.where('habitId').equals(localHabitId).toArray()
    const localByDate = new Map(localEntries.map((e) => [e.date, e]))

    for (const re of remoteEntries) {
      const localEntry = localByDate.get(re.date)
      const entryData: Omit<Entry, 'id'> = {
        habitId: localHabitId,
        date: re.date,
        value: re.value,
        qualified: re.qualified,
        comment: re.comment,
        remoteId: re.id,
      }

      if (localEntry) {
        const remoteUpdated = new Date(re.updated_at).getTime()
        const localUpdated = localEntry.updatedAt?.getTime() ?? 0
        if (remoteUpdated > localUpdated) {
          await db.entries.update(localEntry.id!, { ...entryData, updatedAt: new Date(re.updated_at) })
        }
      } else {
        await db.entries.add(entryData)
      }
    }
  }
}

export async function syncAll() {
  try {
    await pushHabitsToRemote()
    await pushEntriesToRemote()
    await pullFromRemote()
    return { success: true }
  } catch (err) {
    console.warn('Sync failed (offline?):', err)
    return { success: false, error: err }
  }
}
