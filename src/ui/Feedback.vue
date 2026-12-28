<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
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
// Match the server's validBody rune count without truncating pasted text or IME composition.
const length = computed(() => Array.from(draft.value).length)
const valid = computed(
  () =>
    length.value <= 2000 &&
    /\P{White_Space}/u.test(draft.value.replace(/\u200b|\u200d|\ufeff/g, '')) &&
    !draft.value.includes('\0') &&
    (draft.value.match(/https?:\/\/|www\./gi)?.length ?? 0) < 4,
)
const sending = ref(false)
const status = ref<'' | 'success' | 'duplicate' | 'failed' | 'limited' | 'rejected'>('')
const delivered = computed(() => status.value === 'success' || status.value === 'duplicate')
const field = ref<InstanceType<typeof ElInput>>()
const closeButton = ref<InstanceType<typeof ElButton>>()
const sizeLabels: Record<string, string> = {
  zh: '调节输入框高度',
  en: 'Resize text area',
  ja: '入力欄の高さを調整',
  fr: 'Ajuster la hauteur du champ',
  es: 'Ajustar la altura del campo',
  pt: 'Ajustar a altura do campo',
  ru: 'Изменить высоту поля',
}
let fitHeight = 0,
  startY = 0,
  startHeight = 0
function startSize(event: PointerEvent) {
  const message = field.value?.textarea
  if (!message) return
  if (!event.isPrimary || event.button !== 0) return
  const grip = event.currentTarget as HTMLElement
  grip.setPointerCapture(event.pointerId)
  startY = event.clientY
  startHeight = message.offsetHeight
  const dialog = message.closest('dialog, .feedback-dialog')
  if (dialog) {
    const style = getComputedStyle(dialog)
    const innerLimit =
      parseFloat(style.maxHeight) -
      parseFloat(style.borderTopWidth) -
      parseFloat(style.borderBottomWidth)
    fitHeight = startHeight + innerLimit - dialog.scrollHeight
  }
}
function dragSize(event: PointerEvent) {
  const message = field.value?.textarea
  if (!message) return
  if (!event.isPrimary || !(event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId))
    return
  // The dialog stays centered until it reaches its height limit, then scrolls.
  const edge = startHeight - Math.min(startHeight, fitHeight) / 2 + event.clientY - startY
  const height = edge < fitHeight / 2 ? edge * 2 : edge + fitHeight / 2
  message.style.height = Math.max(96, height) + 'px'
}
function keySize(event: KeyboardEvent) {
  const message = field.value?.textarea
  if (!message) return
  if (!['ArrowUp', 'ArrowDown', 'Home', 'End', 'Enter'].includes(event.key)) return
  event.preventDefault()
  const step = event.key === 'ArrowUp' ? -32 : 32
  message.style.height =
    event.key === 'Enter'
      ? ''
      : event.key === 'Home'
        ? '96px'
        : event.key === 'End'
          ? '65dvh'
          : Math.max(96, message.offsetHeight + step) + 'px'
}
const sizeLabel = computed(() => sizeLabels[props.lang.split('-')[0]] ?? sizeLabels.en)
const heightPercent = ref(0)
let observer: ResizeObserver | undefined
function readyToWrite() {
  field.value?.focus()
  const message = field.value?.textarea
  if (!message) return
  observer?.disconnect()
  observer = new ResizeObserver(() => {
    heightPercent.value = Math.min(
      100,
      Math.round((100 * message.offsetHeight) / Math.max(180, innerHeight * 0.65)),
    )
  })
  observer.observe(message)
}
function closePanel() {
  observer?.disconnect()
  observer = undefined
}
onBeforeUnmount(closePanel)
watch(delivered, async (done) => {
  if (!done) return
  closePanel()
  await nextTick()
  if (visible.value) closeButton.value?.ref?.focus()
})
async function submit() {
  const content = draft.value.trim()
  if (!valid.value || sending.value || delivered.value) return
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
    width="min(704px,94vw)"
    :title="copy.title"
    :show-close="false"
    :close-on-click-modal="false"
    :close-on-press-escape="!sending"
    @opened="readyToWrite"
    @close="closePanel"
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
      :rows="10"
      :aria-label="copy.title"
      :aria-invalid="!!draft && !valid"
      aria-describedby="feedback-limit"
      :disabled="sending"
      :placeholder="copy.placeholder"
      @input="status = ''"
    />
    <div v-if="!delivered" class="feedback-meta">
      <div
        class="size-grip"
        tabindex="0"
        role="separator"
        aria-orientation="horizontal"
        :aria-label="sizeLabel"
        :aria-valuenow="heightPercent"
        aria-valuemin="0"
        aria-valuemax="100"
        @pointerdown="startSize"
        @pointermove="dragSize"
        @keydown="keySize"
        @dblclick="field?.textarea?.style.removeProperty('height')"
      ></div>
      <div id="feedback-limit" :class="{ invalid: draft && !valid }">
        {{ draft && !valid ? copy.rejected : '' }} {{ length }} / 2000
      </div>
    </div>
    <div role="status" :class="{ receipt: delivered }">
      <CheckCircle2 v-if="delivered" :size="21" />{{ status ? copy[status] : '' }}
    </div>
    <template #footer>
      <ElButton ref="closeButton" :disabled="sending" @click="visible = false">{{
        copy.close
      }}</ElButton>
      <ElButton v-if="!delivered" type="primary" :loading="sending" :disabled="!valid" @click="submit"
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
  background: var(--popup-fill);
  color: var(--body);
  --paper: var(--panel, var(--surface));
  --body: var(--text, var(--ink));
  --border: var(--line, var(--edge));
  --el-bg-color-overlay: var(--paper);
  --el-fill-color-blank: var(--control-fill);
  --el-border-color: var(--border);
  --el-text-color-primary: var(--body);
  --el-text-color-regular: var(--body);
  --el-text-color-secondary: var(--muted, var(--sub));
  --el-text-color-placeholder: var(--el-text-color-secondary);
  --el-color-primary: var(--accent);
  --el-dialog-border-radius: 18px;
  --el-dialog-padding-primary: clamp(12px, 2vw, 16px);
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
  padding-bottom: 2px;
}
.feedback-dialog .project {
  color: var(--accent);
  font-size: 13px;
}
.feedback-dialog p {
  margin: 6px 0 10px;
  line-height: 1.65;
}
.feedback-dialog textarea.el-textarea__inner {
  font: 16px/1.55 var(--font);
  padding: 10px 12px;
  height: clamp(168px, 37dvh, 360px);
  min-height: 96px !important;
  max-height: max(180px, 65dvh);
  border-radius: 12px;
}
.feedback-dialog #feedback-limit {
  text-align: end;
  font: 12px var(--font);
  color: var(--el-text-color-secondary);
}
.feedback-dialog #feedback-limit.invalid {
  color: light-dark(#ad3434, #ffb1a7);
}
.feedback-dialog .feedback-meta {
  display: grid;
  grid-template-columns: 88px minmax(0, 1fr);
  align-items: center;
  gap: 8px;
  margin-top: 4px;
}
.feedback-dialog .el-button {
  font: inherit;
  min-height: 42px;
  border-radius: 10px;
}
.feedback-dialog .el-button--primary,
.feedback-dialog .el-button--primary.is-disabled {
  background: var(--strong-fill);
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
  margin-top: 8px;
}
.feedback-dialog .receipt {
  display: flex;
  align-items: center;
  font-size: 16px;
  padding: 12px 0;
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
.feedback-dialog .size-grip {
  width: 88px;
  height: 36px;
  margin: 0 auto;
  cursor: ns-resize;
  display: grid;
  place-items: center;
  touch-action: none;
  user-select: none;
  border-radius: 8px;
  color: var(--accent);
}
.feedback-dialog .size-grip::after {
  content: '';
  width: 42px;
  height: 4px;
  border-block: 2px solid currentColor;
  border-radius: 2px;
  opacity: 0.72;
}
@media (prefers-reduced-motion: no-preference) {
  .feedback-dialog [role='status']:not(:empty) {
    animation: feedback-result 180ms ease-out;
  }
  .feedback-dialog .size-grip::after {
    transition:
      opacity 160ms ease,
      transform 160ms ease;
  }
  .feedback-dialog .size-grip:is(:hover, :focus-visible)::after {
    transform: scaleX(1.28);
  }
  @keyframes feedback-result {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
  }
}
.feedback-dialog .size-grip:hover::after,
.feedback-dialog .size-grip:focus-visible::after {
  opacity: 1;
}
.feedback-dialog .size-grip:focus-visible {
  outline: 2px solid currentColor;
}
.feedback-dialog .el-dialog__footer {
  padding-top: 4px;
}
</style>
