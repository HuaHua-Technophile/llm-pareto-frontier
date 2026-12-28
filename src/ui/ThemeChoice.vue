<script setup lang="ts">
import { computed, nextTick, onMounted, onBeforeUnmount, ref } from 'vue'
import { ElSegmented } from 'element-plus'
const props = defineProps<{ modelValue: string; labels: string[] }>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const modes = ['light', 'dark', 'oled']
const icons = [
  'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  'M20.8 14.2A9 9 0 1 1 9.8 3.2a8.4 8.4 0 0 0 11 11ZM17 3v5m-2.5-2.5h5',
  'M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0ZM18 12a6 6 0 0 1-6 6',
]
const options = computed(() =>
  modes.map((value, i) => ({ value, label: props.labels[i], icon: icons[i] })),
)
const narrow = matchMedia('(max-width:760px)')
const mobile = ref(narrow.matches)
const choice = ref<HTMLElement>()
const scheme = matchMedia('(prefers-color-scheme: dark)')
const night = ref(scheme.matches)
const active = computed(() =>
  modes.includes(props.modelValue) ? props.modelValue : night.value ? 'dark' : 'light',
)
const next = computed(() => (modes.indexOf(active.value) + 1) % modes.length)
// A legacy system preference displays the resolved radio as already checked.
// Selecting that same radio must still pin the user's explicit choice.
function pinCurrent(event: MouseEvent) {
  if (
    props.modelValue === 'system' &&
    event.target instanceof Element &&
    event.target.closest('input:checked')
  ) {
    emit('update:modelValue', active.value)
  }
}
function sync() {
  const restoreFocus = mobile.value !== narrow.matches && choice.value?.contains(document.activeElement)
  mobile.value = narrow.matches
  night.value = scheme.matches
  if (restoreFocus)
    void nextTick(() =>
      choice.value
        ?.querySelector<HTMLElement>('.hh-cycle, input:checked')
        ?.focus({ preventScroll: true }),
    )
}
onMounted(() => {
  sync()
  narrow.addEventListener('change', sync)
  scheme.addEventListener('change', sync)
})
onBeforeUnmount(() => {
  narrow.removeEventListener('change', sync)
  scheme.removeEventListener('change', sync)
})
</script>
<template>
  <div ref="choice" class="hh-choice" :data-choice="active" :data-tone="active">
    <template v-if="!mobile">
      <ElSegmented
        :model-value="active"
        :options="options"
        :aria-label="labels[3]"
        @click.capture="pinCurrent"
        @change="emit('update:modelValue', String($event))"
      >
        <template #default="{ item }">
          <span class="hh-symbol" :title="item.label">
            <svg aria-hidden="true" viewBox="0 0 24 24"><path :d="item.icon" /></svg>
            <span class="hh-caption">{{ item.label }}</span>
          </span>
        </template>
      </ElSegmented>
    </template>
    <button
      v-else
      type="button"
      class="hh-cycle"
      :title="labels[3] + ' · ' + labels[modes.indexOf(active)] + ' → ' + labels[next]"
      :aria-label="labels[3] + ' · ' + labels[modes.indexOf(active)] + ' → ' + labels[next]"
      @click="emit('update:modelValue', modes[next])"
    >
      <svg :key="active" aria-hidden="true" viewBox="0 0 24 24">
        <path :d="icons[modes.indexOf(active)]" />
      </svg>
    </button>
  </div>
</template>
