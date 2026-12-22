<script setup lang="ts">
import { Globe } from '@lucide/vue'
import { ElOption, ElSelect } from 'element-plus'
import 'element-plus/es/components/select/style/css'

const documentLanguage = document.documentElement.lang
const props = defineProps<{ label: string; choices: { value: string; label: string; href: string }[] }>()
function switchTo(value: string) {
  const choice = props.choices.find((item) => item.value === value)
  if (!choice) return
  try {
    localStorage.setItem('frontier.lang', value)
  } catch {
    /* private browsing */
  }
  location.assign(choice.href)
}
</script>
<template>
  <ElSelect
    class="directory-locale"
    popper-class="directory-locales"
    :aria-label="label"
    :model-value="documentLanguage"
    @change="switchTo"
  >
    <template #prefix><Globe :size="16" aria-hidden="true" /></template>
    <ElOption v-for="item in choices" :key="item.value" :label="item.label" :value="item.value"
      ><span :lang="item.value">{{ item.label }}</span></ElOption
    >
  </ElSelect>
</template>
