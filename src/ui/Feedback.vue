<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElButton, ElDialog, ElInput } from 'element-plus'
import { MessageSquarePlus, Send, CheckCircle2 } from '@lucide/vue'
import 'element-plus/theme-chalk/base.css'
import 'element-plus/theme-chalk/el-dialog.css'
import 'element-plus/theme-chalk/el-overlay.css'
import 'element-plus/theme-chalk/el-input.css'
import 'element-plus/theme-chalk/el-button.css'
import 'element-plus/theme-chalk/el-icon.css'
import { version } from '../../package.json'
import { feedbackCopy } from '../platform/feedback'

const props = defineProps<{ lang: string }>()
const copy = computed(() => feedbackCopy(props.lang))
const visible = ref(false)
const draft = ref('')
const sending = ref(false)
const status = ref<'' | 'success' | 'duplicate' | 'failed' | 'limited' | 'rejected'>('')
const delivered = computed(() => status.value === 'success' || status.value === 'duplicate')
const field = ref<InstanceType<typeof ElInput>>()
async function submit() {
  const content = draft.value.trim()
  if (!content || sending.value || delivered.value) return
  sending.value = true
  status.value = ''
  try {
    const result = await fetch('https://pc.hua31.com/api/feedback', {
      method: 'POST',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: 'pareto', version, content }),
      signal: AbortSignal.timeout(15000),
    })
    if (result.status === 201 && (await result.json()).ok === true) status.value = 'success'
    else if (result.status === 409) status.value = 'duplicate'
    else if (result.status === 429) status.value = 'limited'
    else status.value = [400, 413, 422].includes(result.status) ? 'rejected' : 'failed'
    if (delivered.value) draft.value = ''
  } catch {
    status.value = 'failed'
  } finally {
    sending.value = false
  }
}
</script>
<template>
  <ElButton class="feedback-link" text @click="visible = true"
    ><MessageSquarePlus :size="17" />{{ copy.title }}</ElButton
  >
  ·
  <a
    href="https://github.com/HuaHua-Technophile/llm-pareto-frontier/issues"
    rel="noopener noreferrer"
    target="_blank"
    >GitHub Issues ↗</a
  >
  <ElDialog
    v-model="visible"
    class="feedback-dialog"
    append-to-body
    align-center
    width="min(480px,94vw)"
    :title="copy.title"
    :show-close="false"
    :close-on-click-modal="false"
    :close-on-press-escape="!sending"
    @opened="field?.focus()"
    @closed="status = ''"
  >
    <div class="project">LLM Pareto Frontier · v{{ version }}</div>
    <p v-if="!delivered">{{ copy.hint }}</p>
    <ElInput
      v-if="!delivered"
      ref="field"
      v-model="draft"
      type="textarea"
      resize="none"
      :rows="5"
      :aria-label="copy.title"
      maxlength="2000"
      show-word-limit
      :disabled="sending"
      :placeholder="copy.placeholder"
      @input="status = ''"
    />
    <div role="status" :class="{ receipt: delivered }">
      <CheckCircle2 v-if="delivered" :size="21" />{{ status ? copy[status] : '' }}
    </div>
    <template #footer>
      <ElButton :disabled="sending" @click="visible = false">{{ copy.close }}</ElButton>
      <ElButton
        v-if="!delivered"
        type="primary"
        :loading="sending"
        :disabled="!draft.trim()"
        @click="submit"
        ><Send v-if="!sending" :size="16" />{{ copy.send }}</ElButton
      >
    </template>
  </ElDialog>
</template>
<style>
.el-button.feedback-link.is-text {
  color: var(--accent);
  font: inherit;
  font-weight: 600;
  min-height: 42px;
  padding-inline: 6px;
  vertical-align: middle;
}
.feedback-link svg,
.feedback-dialog svg {
  color: inherit;
  margin-inline-end: 8px;
  flex: none;
}
.el-dialog.feedback-dialog {
  background: var(--paper);
  color: var(--body);
  --paper: var(--panel, var(--surface));
  --body: var(--text, var(--ink));
  --border: var(--line, var(--edge));
  --el-bg-color-overlay: var(--paper);
  --el-fill-color-blank: var(--paper);
  --el-border-color: var(--border);
  --el-text-color-primary: var(--body);
  --el-text-color-regular: var(--body);
  --el-text-color-secondary: var(--muted, var(--sub));
  --el-text-color-placeholder: var(--el-text-color-secondary);
  --el-color-primary: var(--accent);
  --el-dialog-border-radius: 18px;
  --el-dialog-padding-primary: clamp(16px, 5vw, 26px);
  max-height: 92dvh;
  overflow: auto;
  border: 1px solid var(--border);
  font: 15px/1.6 var(--font);
}
.feedback-dialog .el-dialog__title {
  font-size: 21px;
  font-weight: 700;
}
.feedback-dialog .el-dialog__header {
  padding-bottom: 4px;
}
.feedback-dialog .project {
  color: var(--accent);
  font-size: 13px;
}
.feedback-dialog p {
  margin: 14px 0;
  line-height: 1.65;
}
.feedback-dialog textarea.el-textarea__inner {
  font: 16px/1.55 var(--font);
  padding: 12px 14px 34px;
  border-radius: 12px;
}
.feedback-dialog .el-input__count {
  font: 12px var(--font);
  color: var(--el-text-color-secondary);
}
.feedback-dialog .el-button {
  font: inherit;
  min-height: 42px;
  border-radius: 10px;
}
.feedback-dialog .el-button--primary,
.feedback-dialog .el-button--primary.is-disabled {
  background: var(--body);
  border-color: var(--body);
  color: var(--paper);
}
.feedback-dialog .el-button--primary:hover {
  opacity: 0.85;
}
.feedback-dialog .el-button.is-disabled {
  opacity: 0.55;
}
.feedback-dialog [role='status']:not(:empty) {
  margin-top: 14px;
}
.feedback-dialog .receipt {
  display: flex;
  align-items: center;
  font-size: 16px;
  padding: 18px 0;
}
.feedback-dialog .el-dialog__footer {
  display: flex;
  margin: 0;
  border: 0;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}
.feedback-dialog .el-button + .el-button {
  margin: 0;
}
</style>
