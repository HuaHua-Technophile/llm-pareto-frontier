<script setup lang="ts">
import Disclosure from './Disclosure.vue'
import { computed, inject, ref, watch } from 'vue'
import { tableFeatures, useTable, columnVisibilityFeature } from '@tanstack/vue-table'
import { ElButton, ElCheckbox } from 'element-plus'
import { translate as t } from './language'
import { useSession, pinia } from './session'
const props = defineProps<{ titles: string[]; data: any[][]; choose?: boolean }>()
const store = useSession(pinia)
const inspect = inject<(id: string) => void>('inspectConfig', store.pick)
const features = tableFeatures({ columnVisibilityFeature })
const columns = props.titles.map((header, i) => ({
  header,
  id: String(i),
  accessorFn: (r: any[]) => r[i],
}))
const data = computed(() => props.data)
const table = useTable({ features, columns, data })
// Translation and recalculation replace row arrays. Retain only stable keys,
// including a separate occurrence for repeated model IDs in the evidence tables.
function primary(row: any[]) {
  const first = row[0]
  return Array.isArray(first) ? (first[0]?.name ?? first[0]?.id ?? first[0]?.url) : first
}
const keys = computed(() => {
  const counts = new Map<string, number>()
  return data.value.map((row) => {
    const id = String(primary(row))
    const index = counts.get(id) ?? 0
    counts.set(id, index + 1)
    return JSON.stringify([id, index])
  })
})
const expanded = ref(new Set<string>())
watch(keys, (next) => {
  if (!expanded.value.size) return
  const current = new Set(next)
  for (const key of expanded.value) if (!current.has(key)) expanded.value.delete(key)
})
const toggle = (key: string) => {
  if (!expanded.value.delete(key)) expanded.value.add(key)
}
const visible = computed(() => table.getVisibleLeafColumns().map((c) => Number(c.id)))
</script>
<template>
  <Disclosure class="columns">
    <template #summary>{{ t('显示列') }}</template>
    <ElCheckbox
      v-for="col in table.getAllLeafColumns().slice(1)"
      :key="col.id"
      :model-value="col.getIsVisible()"
      @change="(v) => col.toggleVisibility(!!v)"
      >{{ t(titles[Number(col.id)]) }}</ElCheckbox
    >
  </Disclosure>
  <div class="scroll" tabindex="0">
    <table :style="{ minWidth: Math.max(300, 170 + (visible.length - 1) * 117) + 'px' }">
      <thead>
        <tr>
          <th v-for="i in visible" :key="i" scope="col">{{ t(titles[i]) }}</th>
        </tr>
      </thead>
      <tbody>
        <template v-for="row in table.getRowModel().rows" :key="keys[row.index]">
          <tr :class="{ chosen: choose && store.selected.has(row.original[0]) }">
            <td v-for="i in visible" :key="i" :class="{ numeric: typeof row.original[i] === 'number' }">
              <ElButton
                link
                v-if="i === 0"
                :aria-expanded="expanded.has(keys[row.index])"
                :aria-label="t('详情') + ' ' + primary(row.original)"
                @click="toggle(keys[row.index])"
              >
                {{ expanded.has(keys[row.index]) ? '−' : '+' }}
              </ElButton>
              <ElButton
                link
                v-if="!i && choose"
                :aria-pressed="store.selected.has(row.original[0])"
                @click="inspect(row.original[0])"
              >
                {{ row.original[0] }}
              </ElButton>
              <template v-else-if="Array.isArray(row.original[i])"
                ><div v-for="r in row.original[i]" :key="r.url + r.bench">
                  <a :href="r.url" target="_blank" rel="noopener noreferrer"
                    >{{ t(r.name || r.org) }} ↗</a
                  >
                  {{ r.info }}
                </div></template
              >
              <template v-else>{{ t(String(row.original[i] ?? '—')) }}</template>
            </td>
          </tr>
          <Transition name="row-expand">
            <tr v-if="expanded.has(keys[row.index])" class="expanded">
              <td :colspan="visible.length">
                <div class="unfold">
                  <div>
                    <dl>
                      <template v-for="(title, i) in titles" :key="i"
                        ><dt>{{ t(title) }}</dt>
                        <dd>
                          {{
                            Array.isArray(row.original[i])
                              ? row.original[i]
                                  .map((r: any) => [r.name || r.org, r.url, r.info].join(' '))
                                  .join(' · ')
                              : t(String(row.original[i] ?? '—'))
                          }}
                        </dd></template
                      >
                    </dl>
                  </div>
                </div>
              </td>
            </tr></Transition
          >
        </template>
      </tbody>
    </table>
  </div>
</template>
<style scoped>
.expanded > td {
  padding-block: 0;
}
.expanded .unfold {
  position: sticky;
  left: 0;
  max-width: min(100%, calc(100vw - 56px));
}
.numeric {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
</style>
