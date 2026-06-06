<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import MarkerCross from './MarkerCross.vue'
import type { Habit, Entry } from '../types'
import { useEntries } from '../composables/useEntries'

const props = defineProps<{
  habit: Habit
}>()

const emit = defineEmits<{
  (e: 'open-log', date: string): void
  (e: 'quick-log', date: string): void
}>()

const { entriesByHabit, loadEntries, computeStreaks } = useEntries()

const currentMonth = ref(new Date().getMonth())
const currentYear = ref(new Date().getFullYear())
const animatingDate = ref<string | null>(null)

const today = computed(() => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
})

const monthName = computed(() => {
  return new Date(currentYear.value, currentMonth.value).toLocaleString('default', {
    month: 'long',
    year: 'numeric',
  })
})

const daysInMonth = computed(() => {
  return new Date(currentYear.value, currentMonth.value + 1, 0).getDate()
})

const firstDayOfWeek = computed(() => {
  return new Date(currentYear.value, currentMonth.value, 1).getDay()
})

const calendarDays = computed(() => {
  const days: (number | null)[] = []
  for (let i = 0; i < firstDayOfWeek.value; i++) days.push(null)
  for (let d = 1; d <= daysInMonth.value; d++) days.push(d)
  return days
})

const streaks = computed(() => {
  if (!props.habit.id) return { current: 0, longest: 0 }
  return computeStreaks(props.habit.id)
})

const hasAnyQualifiedEntry = computed(() => {
  const map = entriesByHabit.value.get(props.habit.id!)
  if (!map) return false
  for (const entry of map.values()) {
    if (entry.qualified) return true
  }
  return false
})

const yesterdayMissed = computed(() => {
  if (!hasAnyQualifiedEntry.value) return false
  const d = new Date()
  d.setDate(d.getDate() - 1)
  const key = formatDateUtil(d)
  const map = entriesByHabit.value.get(props.habit.id!)
  if (!map) return true
  const entry = map.get(key)
  return !entry || !entry.qualified
})

const todayDone = computed(() => {
  const map = entriesByHabit.value.get(props.habit.id!)
  if (!map) return false
  const entry = map.get(today.value)
  return entry?.qualified ?? false
})

const neverMissTwice = computed(() => yesterdayMissed.value && !todayDone.value)

const isSimpleHabit = computed(() => props.habit.thresholdValue === null)

function formatDateUtil(d: Date): string {
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function dateKey(day: number): string {
  return `${currentYear.value}-${String(currentMonth.value + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function getEntry(day: number): Entry | undefined {
  const map = entriesByHabit.value.get(props.habit.id!)
  if (!map) return undefined
  return map.get(dateKey(day))
}

function prevMonth() {
  if (currentMonth.value === 0) {
    currentMonth.value = 11
    currentYear.value--
  } else {
    currentMonth.value--
  }
}

function nextMonth() {
  if (currentMonth.value === 11) {
    currentMonth.value = 0
    currentYear.value++
  } else {
    currentMonth.value++
  }
}

function goToToday() {
  const now = new Date()
  currentMonth.value = now.getMonth()
  currentYear.value = now.getFullYear()
}

function onDayClick(day: number) {
  const dk = dateKey(day)
  const existing = getEntry(day)
  if (isSimpleHabit.value && !existing) {
    emit('quick-log', dk)
  } else {
    emit('open-log', dk)
  }
}

watch(
  () => props.habit.id,
  (id) => {
    if (id) loadEntries(id)
  },
  { immediate: true }
)

const markerSound = new Audio('/marker-stroke.mp3')
markerSound.volume = 0.6

defineExpose({
  triggerAnimation(date: string) {
    animatingDate.value = date
    markerSound.currentTime = 0
    markerSound.play().catch(() => {})
    setTimeout(() => {
      animatingDate.value = null
    }, 600)
  },
})
</script>

<template>
  <div class="calendar-wrapper">
    <!-- SVG filter for marker roughness -->
    <svg width="0" height="0" style="position: absolute">
      <defs>
        <filter id="marker-roughness">
          <feTurbulence type="turbulence" baseFrequency="0.04" numOctaves="4" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.5" />
        </filter>
      </defs>
    </svg>

    <div class="calendar-header">
      <button class="nav-btn" @click="prevMonth">&lsaquo;</button>
      <h2 class="month-title" @click="goToToday">{{ monthName }}</h2>
      <button class="nav-btn" @click="nextMonth">&rsaquo;</button>
    </div>

    <div class="sub-header">
      <div v-if="neverMissTwice" class="never-miss-warning">
        Don't break the chain — yesterday was missed
      </div>
      <div class="streaks">
        <span class="streak-badge">
          Current: <strong>{{ streaks.current }}</strong>
        </span>
        <span class="streak-badge">
          Best: <strong>{{ streaks.longest }}</strong>
        </span>
      </div>
    </div>

    <div class="calendar-grid">
      <div v-for="dow in ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']" :key="dow" class="day-header">
        {{ dow }}
      </div>
      <div
        v-for="(day, i) in calendarDays"
        :key="i"
        class="day-cell"
        :class="{
          empty: day === null,
          today: day !== null && dateKey(day) === today,
          'has-entry': day !== null && getEntry(day),
          'never-miss-twice': day !== null && dateKey(day) === today && neverMissTwice,
        }"
        @click="day !== null && onDayClick(day)"
      >
        <template v-if="day !== null">
          <span class="day-number">{{ day }}</span>
          <MarkerCross
            v-if="getEntry(day)?.qualified"
            :animate="animatingDate === dateKey(day)"
            :size="44"
          />
          <MarkerCross
            v-else-if="getEntry(day) && !getEntry(day)?.qualified"
            :partial="true"
            :size="44"
          />
          <div v-if="getEntry(day)?.comment" class="reflection-tooltip">
            {{ getEntry(day)!.comment }}
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.calendar-wrapper {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
  background:
    repeating-linear-gradient(
      0deg,
      transparent,
      transparent 59px,
      rgba(0, 0, 0, 0.03) 59px,
      rgba(0, 0, 0, 0.03) 60px
    ),
    linear-gradient(180deg, #fdf6e3 0%, #fef9ef 100%);
  border-radius: 12px;
  box-shadow:
    0 4px 24px rgba(0, 0, 0, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.6);
  border: 1px solid #d4c5a0;
  position: relative;
}

.calendar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.month-title {
  font-family: 'Patrick Hand', 'Caveat', 'Comic Sans MS', cursive;
  font-size: 1.8rem;
  color: #2c2416;
  margin: 0;
  cursor: pointer;
  user-select: none;
}

.nav-btn {
  background: none;
  border: 2px solid #c4b48a;
  border-radius: 8px;
  font-size: 1.5rem;
  width: 40px;
  height: 40px;
  cursor: pointer;
  color: #5a4a2a;
  transition: all 0.15s;
  display: flex;
  align-items: center;
  justify-content: center;
}
.nav-btn:hover {
  background: rgba(0, 0, 0, 0.05);
  border-color: #a09070;
}

.sub-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  flex-wrap: wrap;
  gap: 8px;
}

.never-miss-warning {
  font-family: 'Patrick Hand', 'Caveat', cursive;
  font-size: 0.95rem;
  color: #cc1111;
  font-weight: 700;
  animation: nudge 2s ease-in-out infinite;
}

@keyframes nudge {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.streaks {
  display: flex;
  gap: 12px;
  margin-left: auto;
}
.streak-badge {
  font-family: 'Patrick Hand', 'Caveat', cursive;
  font-size: 0.85rem;
  color: #7a6a4a;
  background: rgba(0, 0, 0, 0.04);
  padding: 2px 10px;
  border-radius: 12px;
}
.streak-badge strong {
  color: #cc1111;
}

.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 2px;
}

.day-header {
  text-align: center;
  font-family: 'Patrick Hand', 'Caveat', cursive;
  font-size: 0.85rem;
  color: #8a7a5a;
  padding: 4px 0 8px;
  font-weight: 600;
}

.day-cell {
  position: relative;
  aspect-ratio: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s;
  border: 1.5px solid transparent;
}
.day-cell:not(.empty):hover {
  background: rgba(0, 0, 0, 0.05);
}
.day-cell.empty {
  cursor: default;
}
.day-cell.today {
  border-color: #cc1111;
  background: rgba(204, 17, 17, 0.04);
  box-shadow: 0 0 8px rgba(204, 17, 17, 0.15);
}
.day-cell.never-miss-twice {
  border-width: 2.5px;
  background: rgba(204, 17, 17, 0.08);
  box-shadow: 0 0 14px rgba(204, 17, 17, 0.3);
  animation: pulse-border 1.5s ease-in-out infinite;
}
@keyframes pulse-border {
  0%, 100% { box-shadow: 0 0 8px rgba(204, 17, 17, 0.3); }
  50% { box-shadow: 0 0 18px rgba(204, 17, 17, 0.5); }
}

.reflection-tooltip {
  display: none;
  position: absolute;
  bottom: calc(100% + 8px);
  left: 50%;
  transform: translateX(-50%);
  background: #2c2416;
  color: #fdf6e3;
  font-family: 'Patrick Hand', 'Caveat', cursive;
  font-size: 0.85rem;
  line-height: 1.3;
  padding: 8px 12px;
  border-radius: 8px;
  white-space: normal;
  width: max-content;
  max-width: 220px;
  z-index: 10;
  pointer-events: none;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}
.reflection-tooltip::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  border: 6px solid transparent;
  border-top-color: #2c2416;
}
.day-cell:hover .reflection-tooltip {
  display: block;
}

.day-number {
  font-family: 'Patrick Hand', 'Caveat', cursive;
  font-size: 1.1rem;
  color: #3a2a1a;
  z-index: 1;
  position: relative;
  user-select: none;
}
</style>
