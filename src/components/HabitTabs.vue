<script setup lang="ts">
import type { Habit } from '../types'

defineProps<{
  habits: Habit[]
  activeId: number | null
}>()

defineEmits<{
  (e: 'select', id: number): void
  (e: 'add'): void
  (e: 'edit', habit: Habit): void
}>()
</script>

<template>
  <div class="tabs-bar">
    <div class="tabs-scroll">
      <button
        v-for="habit in habits"
        :key="habit.id"
        class="tab"
        :class="{ active: habit.id === activeId }"
        :style="{
          '--accent': habit.colour,
          borderBottomColor: habit.id === activeId ? habit.colour : 'transparent',
        }"
        @click="$emit('select', habit.id!)"
        @dblclick="$emit('edit', habit)"
      >
        <span class="tab-dot" :style="{ background: habit.colour }" />
        {{ habit.name }}
      </button>
    </div>
    <button class="add-btn" @click="$emit('add')" title="Add habit">+</button>
  </div>
</template>

<style scoped>
.tabs-bar {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px 16px;
  background: rgba(44, 36, 22, 0.03);
  border-bottom: 2px solid #d4c5a0;
}

.tabs-scroll {
  display: flex;
  gap: 4px;
  overflow-x: auto;
  flex: 1;
  scrollbar-width: none;
}
.tabs-scroll::-webkit-scrollbar {
  display: none;
}

.tab {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border: none;
  background: none;
  font-family: 'Patrick Hand', 'Caveat', cursive;
  font-size: 1.1rem;
  color: #7a6a4a;
  cursor: pointer;
  border-bottom: 3px solid transparent;
  white-space: nowrap;
  transition: all 0.15s;
  border-radius: 8px 8px 0 0;
}
.tab:hover {
  color: #3a2a1a;
  background: rgba(0, 0, 0, 0.03);
}
.tab.active {
  color: #2c2416;
  font-weight: 700;
  background: rgba(0, 0, 0, 0.02);
}

.tab-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.add-btn {
  width: 36px;
  height: 36px;
  border: 2px dashed #c4b48a;
  border-radius: 8px;
  background: none;
  font-size: 1.3rem;
  color: #8a7a5a;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: all 0.15s;
}
.add-btn:hover {
  border-color: #cc1111;
  color: #cc1111;
  background: rgba(204, 17, 17, 0.04);
}
</style>
