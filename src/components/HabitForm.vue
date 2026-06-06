<script setup lang="ts">
import { ref, watch } from 'vue'
import type { Habit } from '../types'

const props = defineProps<{
  visible: boolean
  habit?: Habit | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'save', data: { name: string; ruleText: string; thresholdValue: number | null; thresholdUnit: string | null; colour: string }): void
  (e: 'delete', id: number): void
}>()

const confirmingDelete = ref(false)

const name = ref('')
const ruleText = ref('')
const hasThreshold = ref(false)
const thresholdValue = ref('')
const thresholdUnit = ref('')
const colour = ref('#e74c3c')

const colours = ['#e74c3c', '#e67e22', '#f1c40f', '#2ecc71', '#3498db', '#9b59b6', '#1abc9c', '#34495e']

watch(
  () => props.visible,
  (vis) => {
    if (vis && props.habit) {
      name.value = props.habit.name
      ruleText.value = props.habit.ruleText
      hasThreshold.value = props.habit.thresholdValue !== null
      thresholdValue.value = props.habit.thresholdValue !== null ? String(props.habit.thresholdValue) : ''
      thresholdUnit.value = props.habit.thresholdUnit ?? ''
      colour.value = props.habit.colour
    } else if (vis) {
      name.value = ''
      ruleText.value = ''
      hasThreshold.value = false
      thresholdValue.value = ''
      thresholdUnit.value = ''
      colour.value = '#e74c3c'
    }
    confirmingDelete.value = false
  }
)

function save() {
  if (!name.value.trim()) return
  emit('save', {
    name: name.value.trim(),
    ruleText: ruleText.value.trim(),
    thresholdValue: hasThreshold.value ? parseFloat(thresholdValue.value) || null : null,
    thresholdUnit: hasThreshold.value && thresholdUnit.value.trim() ? thresholdUnit.value.trim() : null,
    colour: colour.value,
  })
  emit('close')
}
</script>

<template>
  <Teleport to="body">
    <div v-if="visible" class="dialog-overlay" @click.self="$emit('close')">
      <div class="dialog">
        <h3 class="dialog-title">{{ habit ? 'Edit Habit' : 'New Habit' }}</h3>

        <div class="field">
          <label class="field-label">Name</label>
          <input v-model="name" class="field-input" placeholder="e.g. Running" />
        </div>

        <div class="field">
          <label class="field-label">What counts?</label>
          <input v-model="ruleText" class="field-input" placeholder="e.g. Run at least 10 minutes" />
        </div>

        <div class="field">
          <label class="checkbox-label">
            <input v-model="hasThreshold" type="checkbox" />
            Has a numeric threshold
          </label>
        </div>

        <div v-if="hasThreshold" class="threshold-row">
          <div class="field" style="flex: 1">
            <label class="field-label">Minimum</label>
            <input v-model="thresholdValue" type="number" class="field-input" placeholder="10" inputmode="decimal" />
          </div>
          <div class="field" style="flex: 1">
            <label class="field-label">Unit</label>
            <input v-model="thresholdUnit" class="field-input" placeholder="minutes" />
          </div>
        </div>

        <div class="field">
          <label class="field-label">Colour</label>
          <div class="colour-row">
            <button
              v-for="c in colours"
              :key="c"
              class="colour-swatch"
              :class="{ active: colour === c }"
              :style="{ background: c }"
              @click="colour = c"
            />
          </div>
        </div>

        <div class="dialog-actions">
          <div v-if="habit" class="delete-area">
            <button
              v-if="!confirmingDelete"
              class="btn btn-delete"
              @click="confirmingDelete = true"
            >
              Delete
            </button>
            <template v-else>
              <span class="delete-confirm-text">Delete this habit and all its entries?</span>
              <button class="btn btn-delete" @click="emit('delete', habit!.id!); emit('close')">
                Yes, delete
              </button>
              <button class="btn btn-secondary" @click="confirmingDelete = false">No</button>
            </template>
          </div>
          <div class="action-buttons">
            <button class="btn btn-secondary" @click="$emit('close')">Cancel</button>
            <button class="btn btn-primary" @click="save" :disabled="!name.trim()">
              {{ habit ? 'Save' : 'Create' }}
            </button>
          </div>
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
  max-width: 420px;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.25);
  border: 1px solid #d4c5a0;
}

.dialog-title {
  font-family: 'Patrick Hand', 'Caveat', cursive;
  font-size: 1.4rem;
  color: #2c2416;
  margin: 0 0 20px;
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

.field-input {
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
.field-input:focus {
  outline: none;
  border-color: #cc1111;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.9rem;
  color: #5a4a2a;
  cursor: pointer;
}

.threshold-row {
  display: flex;
  gap: 12px;
}

.colour-row {
  display: flex;
  gap: 8px;
}

.colour-swatch {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 3px solid transparent;
  cursor: pointer;
  transition: all 0.15s;
}
.colour-swatch.active {
  border-color: #2c2416;
  transform: scale(1.15);
}
.colour-swatch:hover {
  transform: scale(1.1);
}

.dialog-actions {
  margin-top: 24px;
}

.delete-area {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.delete-confirm-text {
  font-size: 0.85rem;
  color: #cc1111;
  font-weight: 600;
}

.btn-delete {
  background: none;
  border: 1px solid #cc1111;
  color: #cc1111;
  padding: 6px 14px;
  border-radius: 8px;
  font-size: 0.85rem;
  cursor: pointer;
  font-weight: 600;
}
.btn-delete:hover {
  background: rgba(204, 17, 17, 0.08);
}

.action-buttons {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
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
.btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.btn-primary {
  background: #cc1111;
  color: white;
}
.btn-primary:hover:not(:disabled) {
  background: #aa0e0e;
}

.btn-secondary {
  background: transparent;
  color: #5a4a2a;
}
.btn-secondary:hover {
  background: rgba(0, 0, 0, 0.05);
}
</style>
