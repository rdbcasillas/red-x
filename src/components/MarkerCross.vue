<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'

const props = defineProps<{
  animate?: boolean
  partial?: boolean
  size?: number
}>()

const seed = Math.random() * 1000
const s = props.size ?? 40
const pad = 4
const overshoot = 6

function rand(base: number, variance: number) {
  const x = Math.sin(seed + base) * 10000
  return (x - Math.floor(x)) * variance * 2 - variance
}

const x1 = pad + rand(1, 3)
const y1 = pad + rand(2, 3)
const x2 = s - pad + overshoot + rand(3, 2)
const y2 = s - pad + overshoot + rand(4, 2)

const x3 = s - pad + overshoot + rand(5, 2)
const y3 = pad + rand(6, 3)
const x4 = pad + rand(7, 3)
const y4 = s - pad + overshoot + rand(8, 2)

const cx1 = (x1 + x2) / 2 + rand(9, 5)
const cy1 = (y1 + y2) / 2 + rand(10, 5)
const cx2 = (x3 + x4) / 2 + rand(11, 5)
const cy2 = (y3 + y4) / 2 + rand(12, 5)

const stroke1 = `M ${x1} ${y1} Q ${cx1} ${cy1} ${x2} ${y2}`
const stroke2 = `M ${x3} ${y3} Q ${cx2} ${cy2} ${x4} ${y4}`

const path1Ref = ref<SVGPathElement | null>(null)
const path2Ref = ref<SVGPathElement | null>(null)
const animating = ref(false)
const showStroke2 = ref(!props.animate)

onMounted(() => {
  if (props.animate) {
    animateStrokes()
  }
})

watch(
  () => props.animate,
  (val) => {
    if (val) animateStrokes()
  }
)

function animateStrokes() {
  animating.value = true
  showStroke2.value = false

  const p1 = path1Ref.value
  if (p1) {
    const len = p1.getTotalLength()
    p1.style.strokeDasharray = `${len}`
    p1.style.strokeDashoffset = `${len}`
    p1.getBoundingClientRect()
    p1.style.transition = 'stroke-dashoffset 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
    p1.style.strokeDashoffset = '0'
  }

  setTimeout(() => {
    showStroke2.value = true
    const p2 = path2Ref.value
    if (p2) {
      const len = p2.getTotalLength()
      p2.style.strokeDasharray = `${len}`
      p2.style.strokeDashoffset = `${len}`
      p2.getBoundingClientRect()
      p2.style.transition = 'stroke-dashoffset 0.18s cubic-bezier(0.4, 0, 0.2, 1)'
      p2.style.strokeDashoffset = '0'
    }
    setTimeout(() => {
      animating.value = false
    }, 200)
  }, 220)
}

const strokeWidth = props.partial ? 2 : 3.5 + rand(13, 0.8)
const strokeColor = props.partial ? 'rgba(200, 60, 60, 0.35)' : '#cc1111'
const viewSize = s + overshoot + pad
</script>

<template>
  <svg
    :width="viewSize"
    :height="viewSize"
    :viewBox="`0 0 ${viewSize} ${viewSize}`"
    class="marker-cross"
    :class="{ partial }"
  >
    <path
      ref="path1Ref"
      :d="stroke1"
      fill="none"
      :stroke="strokeColor"
      :stroke-width="strokeWidth"
      stroke-linecap="round"
    />
    <path
      v-if="showStroke2"
      ref="path2Ref"
      :d="stroke2"
      fill="none"
      :stroke="strokeColor"
      :stroke-width="strokeWidth"
      stroke-linecap="round"
    />
  </svg>
</template>

<style scoped>
.marker-cross {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  pointer-events: none;
  filter: url(#marker-roughness);
}
.marker-cross.partial {
  opacity: 0.5;
}
</style>
