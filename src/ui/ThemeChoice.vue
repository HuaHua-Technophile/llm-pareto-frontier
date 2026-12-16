<script setup lang="ts">
import { computed } from 'vue'
import { ElSegmented } from 'element-plus'
const props = defineProps<{ modelValue: string; labels: string[] }>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const modes = ['light', 'dark', 'oled', 'system']
const index = computed(() => modes.indexOf(props.modelValue))
const options = computed(() => modes.slice(0, 3).map((value, i) => ({ value, label: props.labels[i] })))
</script>
<template>
  <div class="hh-choice" :data-choice="modelValue">
    <ElSegmented
      :model-value="modelValue"
      :options="options"
      :aria-label="labels[4]"
      @change="emit('update:modelValue', String($event))"
    />
    <button
      type="button"
      class="hh-auto"
      :aria-pressed="index === 3"
      :title="labels[3]"
      :aria-label="labels[3]"
      @click="emit('update:modelValue', 'system')"
    >
      <svg
        viewBox="0 0 24 24"
        width="17"
        height="17"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        aria-hidden="true"
      >
        <rect x="2" y="4" width="20" height="14" rx="3" />
        <path d="M12 18v3M7 21h10" />
      </svg>
    </button>
    <button
      class="hh-cycle"
      type="button"
      :aria-label="labels[4] + ' · ' + labels[index] + ' → ' + labels[(index + 1) % 4]"
      @click="emit('update:modelValue', modes[(index + 1) % 4])"
    >
      {{ index === 3 ? '◐' : labels[index] }}
    </button>
  </div>
</template>
