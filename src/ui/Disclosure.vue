<script setup lang="ts">
import { ref, watch } from 'vue'
import { ChevronRight } from '@lucide/vue'

const props = defineProps<{ open?: boolean }>()
const expanded = ref(!!props.open)
const mounted = ref(expanded.value)
const details = ref<HTMLDetailsElement>()

// Keep the native details open until the exit finishes. The slot stays lazy
// and an interrupted close can reverse without rebuilding a large chart.
function setOpen(value: boolean) {
  if (value) mounted.value = true
  else if (details.value?.querySelector(':scope > .unfold')?.contains(document.activeElement))
    details.value.querySelector('summary')?.focus({ preventScroll: true })
  expanded.value = value
}
watch(
  () => props.open,
  (value) => setOpen(!!value),
)
function syncNative(event: Event) {
  const value = (event.target as HTMLDetailsElement).open
  if (value !== mounted.value) setOpen(value)
}
function closed() {
  if (!expanded.value) mounted.value = false
}
</script>
<template>
  <details ref="details" class="disclosure" :open="mounted" @toggle="syncNative">
    <summary :aria-expanded="expanded" @click.prevent="setOpen(!expanded)">
      <ChevronRight :size="16" aria-hidden="true" />
      <slot name="summary" />
    </summary>
    <Transition name="unfold" @after-leave="closed">
      <div v-show="expanded" class="unfold" :inert="!expanded">
        <div><slot v-if="mounted" /></div>
      </div>
    </Transition>
  </details>
</template>
<style>
.disclosure > summary {
  list-style: none;
}
.disclosure > summary::-webkit-details-marker {
  display: none;
}
.disclosure > summary > svg {
  color: var(--accent);
  vertical-align: middle;
  margin-inline-end: 4px;
}
.disclosure > summary[aria-expanded='true'] > svg {
  transform: rotate(90deg);
}
.unfold {
  display: grid;
  grid-template-rows: 1fr;
  grid-template-columns: minmax(0, 1fr);
}
.unfold > div {
  min-height: 0;
  overflow: clip;
}
@media (prefers-reduced-motion: no-preference) {
  .disclosure > summary > svg {
    transition: transform 220ms ease;
  }
  .unfold-enter-active,
  .unfold-leave-active,
  .row-expand-enter-active > td > .unfold,
  .row-expand-leave-active > td > .unfold {
    transition:
      grid-template-rows 260ms ease,
      opacity 180ms ease;
  }
  .unfold-enter-from,
  .unfold-leave-to,
  .row-expand-enter-from > td > .unfold,
  .row-expand-leave-to > td > .unfold {
    grid-template-rows: 0fr;
    opacity: 0;
  }
  .row-expand-enter-active,
  .row-expand-leave-active {
    transition: opacity 260ms ease;
  }
  .row-expand-enter-from,
  .row-expand-leave-to {
    opacity: 0;
  }
}
</style>
