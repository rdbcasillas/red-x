<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { Habit, Entry } from '../types'
import { useEntries } from '../composables/useEntries'
import { db } from '../db'

const props = defineProps<{
  habit: Habit
  date: string
  visible: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'saved', qualified: boolean): void
}>()

const { getEntry, logEntry, deleteEntry } = useEntries()

const value = ref<string>('')
const comment = ref<string>('')
const loadedEntry = ref<Entry | null>(null)

const existing = computed(() => loadedEntry.value ?? getEntry(props.habit.id!, props.date))

const formattedDate = computed(() => {
  const [y, m, d] = props.date.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('default', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
})

const hasThreshold = computed(() => props.habit.thresholdValue !== null)

const wouldQualify = computed(() => {
  if (!hasThreshold.value) return true
  const v = parseFloat(value.value)
  return !isNaN(v) && v >= props.habit.thresholdValue!
})

async function loadExisting() {
  const fromMemory = getEntry(props.habit.id!, props.date)
  if (fromMemory) {
    loadedEntry.value = fromMemory
  } else {
    const fromDb = await db.entries
      .where('[habitId+date]')
      .equals([props.habit.id!, props.date])
      .first()
    loadedEntry.value = fromDb ?? null
  }
  const e = loadedEntry.value
  if (e) {
    value.value = e.value !== null ? String(e.value) : ''
    comment.value = e.comment ?? ''
  } else {
    value.value = ''
    comment.value = ''
  }
}

watch(
  [() => props.visible, () => props.date],
  ([vis]) => {
    if (vis) loadExisting()
  },
  { immediate: true }
)

async function save() {
  const v = hasThreshold.value ? parseFloat(value.value) || null : null
  const qualified = hasThreshold.value ? wouldQualify.value : true
  await logEntry(props.habit.id!, props.date, v, qualified, comment.value || null)
  emit('saved', qualified)
  emit('close')
}

async function remove() {
  await deleteEntry(props.habit.id!, props.date)
  emit('close')
}
</script>

<template>
  <Teleport to="body">
    <div v-if="visible" class="dialog-overlay" @click.self="$emit('close')">
      <div class="dialog">
        <h3 class="dialog-title">{{ formattedDate }}</h3>
        <p class="dialog-rule">{{ habit.ruleText }}</p>

        <div v-if="hasThreshold" class="field">
          <label class="field-label">
            Value ({{ habit.thresholdUnit ?? 'units' }})
            <span class="threshold-note">
              — need {{ habit.thresholdValue }}+ to qualify
            </span>
          </label>
          <input
            v-model="value"
            type="number"
            class="field-input"
            :placeholder="`e.g. ${habit.thresholdValue}`"
            inputmode="decimal"
          />
          <div v-if="value" class="qualify-indicator" :class="{ yes: wouldQualify, no: !wouldQualify }">
            {{ wouldQualify ? 'Qualifies!' : 'Below threshold' }}
          </div>
        </div>

        <div class="field">
          <label class="field-label">Reflection (optional)</label>
          <textarea
            v-model="comment"
            class="field-textarea"
            placeholder="How did it go?"
            rows="2"
          />
        </div>

        <div class="dialog-actions">
          <button v-if="existing" class="btn btn-danger" @click="remove">Remove</button>
          <div class="spacer" />
          <button class="btn btn-secondary" @click="$emit('close')">Cancel</button>
          <button class="btn btn-primary" @click="save">
            {{ existing ? 'Update' : (hasThreshold ? 'Log' : 'Mark Done') }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.dialog-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(2px);
}

.dialog {
  background: #fdf6e3;
  border-radius: 16px;
  padding: 28px;
  width: 90%;
  max-width: 400px;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.25);
  border: 1px solid #d4c5a0;
}

.dialog-title {
  font-family: 'Patrick Hand', 'Caveat', cursive;
  font-size: 1.4rem;
  color: #2c2416;
  margin: 0 0 4px;
}

.dialog-rule {
  font-size: 0.85rem;
  color: #7a6a4a;
  margin: 0 0 20px;
  font-style: italic;
}

.field {
  margin-bottom: 16px;
}

.field-label {
  display: block;
  font-size: 0.85rem;
  color: #5a4a2a;
  margin-bottom: 6px;
  font-weight: 600;
}

.threshold-note {
  font-weight: 400;
  color: #9a8a6a;
}

.field-input,
.field-textarea {
  width: 100%;
  padding: 10px 12px;
  border: 2px solid #d4c5a0;
  border-radius: 8px;
  background: #fffdf5;
  font-size: 1rem;
  color: #2c2416;
  font-family: inherit;
  box-sizing: border-box;
}
.field-input:focus,
.field-textarea:focus {
  outline: none;
  border-color: #cc1111;
}

.field-textarea {
  resize: vertical;
}

.qualify-indicator {
  font-size: 0.8rem;
  margin-top: 4px;
  font-weight: 600;
}
.qualify-indicator.yes {
  color: #2a8a2a;
}
.qualify-indicator.no {
  color: #cc1111;
}

.dialog-actions {
  display: flex;
  gap: 8px;
  margin-top: 24px;
  align-items: center;
}

.spacer {
  flex: 1;
}

.btn {
  padding: 10px 20px;
  border: none;
  border-radius: 8px;
  font-size: 0.95rem;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.15s;
}

.btn-primary {
  background: #cc1111;
  color: white;
}
.btn-primary:hover {
  background: #aa0e0e;
}

.btn-secondary {
  background: transparent;
  color: #5a4a2a;
}
.btn-secondary:hover {
  background: rgba(0, 0, 0, 0.05);
}

.btn-danger {
  background: transparent;
  color: #cc1111;
  border: 1px solid #cc1111;
}
.btn-danger:hover {
  background: rgba(204, 17, 17, 0.05);
}
</style>
