<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue'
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
const mobile = ref(false)
const systemDark = ref(false)
const active = computed(() =>
  props.modelValue === 'system' ? (systemDark.value ? 'dark' : 'light') : props.modelValue,
)
const next = computed(() => (modes.indexOf(active.value) + 1) % 3)
let narrow: MediaQueryList, scheme: MediaQueryList
function sync() {
  systemDark.value = scheme.matches
  mobile.value = narrow.matches
}
onMounted(() => {
  narrow = matchMedia('(max-width:760px)')
  scheme = matchMedia('(prefers-color-scheme: dark)')
  sync()
  for (const m of [narrow, scheme]) m.addEventListener('change', sync)
})
onBeforeUnmount(() => {
  for (const m of [narrow, scheme]) m.removeEventListener('change', sync)
})
watch([mobile, () => props.modelValue], () => {
  if (mobile.value && props.modelValue === 'system') emit('update:modelValue', active.value)
})
</script>
<template>
  <div class="hh-choice" :data-choice="modelValue" :data-tone="active">
    <template v-if="!mobile">
      <ElSegmented
        :model-value="active"
        :options="options"
        :aria-label="labels[4]"
        @change="emit('update:modelValue', String($event))"
      >
        <template #default="{ item }">
          <span
            class="hh-symbol"
            :title="item.label"
            @click="
              modelValue === 'system' && active === item.value && emit('update:modelValue', active)
            "
          >
            <svg aria-hidden="true" viewBox="0 0 24 24"><path :d="item.icon" /></svg>
            <span class="hh-caption">{{ item.label }}</span>
          </span>
        </template>
      </ElSegmented>
      <button
        type="button"
        class="hh-auto"
        :aria-pressed="modelValue === 'system'"
        :title="labels[3]"
        :aria-label="labels[3]"
        @click="emit('update:modelValue', 'system')"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <rect x="2.5" y="4" width="19" height="13.5" rx="3" />
          <path d="M12 18v3M8 21h8" />
        </svg>
      </button>
    </template>
    <button
      v-else
      type="button"
      class="hh-cycle"
      :aria-label="labels[4] + ' · ' + labels[modes.indexOf(active)] + ' → ' + labels[next]"
      @click="emit('update:modelValue', modes[next])"
    >
      <svg :key="active" aria-hidden="true" viewBox="0 0 24 24">
        <path :d="icons[modes.indexOf(active)]" />
      </svg>
    </button>
  </div>
</template>
