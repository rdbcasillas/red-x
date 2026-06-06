<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import HabitTabs from './components/HabitTabs.vue'
import CalendarGrid from './components/CalendarGrid.vue'
import LogDialog from './components/LogDialog.vue'
import HabitForm from './components/HabitForm.vue'
import LoginScreen from './components/LoginScreen.vue'
import { useHabits } from './composables/useHabits'
import { useEntries } from './composables/useEntries'
import { useAuth } from './composables/useAuth'
import { syncAll } from './db/sync'
import type { Habit } from './types'

const { user, loading: authLoading, init: initAuth, signOut } = useAuth()

const {
  activeHabits,
  activeHabit,
  activeHabitId,
  loadHabits,
  addHabit,
  updateHabit,
  archiveHabit,
  deleteHabit,
  setActiveHabit,
} = useHabits()

const { logEntry, loadEntries } = useEntries()
const logDate = ref<string | null>(null)
const showHabitForm = ref(false)
const editingHabit = ref<Habit | null>(null)
const calendarRef = ref<InstanceType<typeof CalendarGrid> | null>(null)
const syncStatus = ref<'idle' | 'syncing' | 'done' | 'offline'>('idle')

async function doSync() {
  syncStatus.value = 'syncing'
  const result = await syncAll()
  syncStatus.value = result.success ? 'done' : 'offline'
  await loadHabits()
  if (activeHabit.value?.id) {
    await loadEntries(activeHabit.value.id)
  }
  setTimeout(() => { syncStatus.value = 'idle' }, 2000)
}

onMounted(() => {
  initAuth()
})

watch(user, async (newUser) => {
  if (newUser) {
    await loadHabits()
    doSync()
  }
})

function openLog(date: string) {
  logDate.value = date
}

async function quickLog(date: string) {
  if (!activeHabit.value) return
  await logEntry(activeHabit.value.id!, date, null, true, null)
  calendarRef.value?.triggerAnimation(date)
  doSync()
}

function onLogSaved(qualified: boolean) {
  if (qualified && logDate.value) {
    calendarRef.value?.triggerAnimation(logDate.value)
  }
  doSync()
}

function openAddHabit() {
  editingHabit.value = null
  showHabitForm.value = true
}

function openEditHabit(habit: Habit) {
  editingHabit.value = habit
  showHabitForm.value = true
}

async function onHabitSave(data: { name: string; ruleText: string; thresholdValue: number | null; thresholdUnit: string | null; colour: string }) {
  if (editingHabit.value) {
    await updateHabit(editingHabit.value.id!, data)
  } else {
    await addHabit(data)
  }
  doSync()
}

async function onHabitDelete(id: number) {
  await deleteHabit(id)
  doSync()
}
</script>

<template>
  <div v-if="authLoading" class="app loading-screen">
    <p class="loading-text">Loading...</p>
  </div>

  <LoginScreen v-else-if="!user" />

  <div v-else class="app">
    <header class="app-header">
      <h1 class="app-title">Red X</h1>
      <div class="header-meta">
        <span v-if="syncStatus === 'syncing'" class="sync-indicator">syncing...</span>
        <span v-else-if="syncStatus === 'offline'" class="sync-indicator offline">offline</span>
        <button class="sign-out-btn" @click="signOut">sign out</button>
      </div>
    </header>

    <HabitTabs
      v-if="activeHabits.length > 0"
      :habits="activeHabits"
      :active-id="activeHabitId"
      @select="setActiveHabit"
      @add="openAddHabit"
      @edit="openEditHabit"
    />

    <main class="app-main">
      <CalendarGrid
        v-if="activeHabit"
        ref="calendarRef"
        :key="activeHabit.id"
        :habit="activeHabit"
        @open-log="openLog"
        @quick-log="quickLog"
      />

      <div v-else class="empty-state">
        <div class="empty-calendar">
          <p class="empty-text">Start tracking a habit</p>
          <button class="btn-add-first" @click="openAddHabit">
            + Add your first habit
          </button>
        </div>
      </div>
    </main>

    <LogDialog
      v-if="activeHabit && logDate"
      :habit="activeHabit"
      :date="logDate"
      :visible="logDate !== null"
      @close="logDate = null"
      @saved="onLogSaved"
    />

    <HabitForm
      :visible="showHabitForm"
      :habit="editingHabit"
      @close="showHabitForm = false"
      @save="onHabitSave"
      @delete="onHabitDelete"
    />

    <footer v-if="activeHabits.length > 0 && activeHabit" class="app-footer">
      <button class="archive-btn" @click="archiveHabit(activeHabit!.id!)">
        Archive "{{ activeHabit.name }}"
      </button>
    </footer>
  </div>
</template>


<style scoped>
.app {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
}

.app-header {
  padding: 16px 20px 8px;
  text-align: center;
}

.app-title {
  font-family: 'Patrick Hand', 'Caveat', 'Comic Sans MS', cursive;
  font-size: 2.2rem;
  color: #cc1111;
  margin: 0;
  text-shadow: 1px 1px 0 rgba(0, 0, 0, 0.08);
  letter-spacing: 1px;
}

.app-main {
  flex: 1;
  padding: 20px 12px;
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 60vh;
}

.empty-calendar {
  text-align: center;
  padding: 40px;
}

.empty-text {
  font-family: 'Patrick Hand', 'Caveat', cursive;
  font-size: 1.4rem;
  color: #8a7a5a;
  margin: 0 0 20px;
}

.btn-add-first {
  padding: 14px 28px;
  background: #cc1111;
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 1.1rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
  font-family: 'Patrick Hand', 'Caveat', cursive;
}
.btn-add-first:hover {
  background: #aa0e0e;
  transform: translateY(-1px);
}

.app-footer {
  padding: 12px 20px 20px;
  text-align: center;
}

.archive-btn {
  background: none;
  border: none;
  color: #9a8a6a;
  font-size: 0.8rem;
  cursor: pointer;
  padding: 4px 8px;
}
.archive-btn:hover {
  color: #cc1111;
}

.header-meta {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-top: -4px;
}

.sync-indicator {
  font-family: 'Patrick Hand', 'Caveat', cursive;
  font-size: 0.75rem;
  color: #8a7a5a;
}
.sync-indicator.offline {
  color: #cc8811;
}

.sign-out-btn {
  background: none;
  border: none;
  font-family: 'Patrick Hand', 'Caveat', cursive;
  font-size: 0.75rem;
  color: #9a8a6a;
  cursor: pointer;
  padding: 2px 6px;
}
.sign-out-btn:hover {
  color: #cc1111;
}

.loading-screen {
  display: flex;
  align-items: center;
  justify-content: center;
}
.loading-text {
  font-family: 'Patrick Hand', 'Caveat', cursive;
  font-size: 1.2rem;
  color: #8a7a5a;
}
</style>
