<script setup lang="ts">
import Disclosure from './Disclosure.vue'
import ThemeChoice from './huahua-ui/ThemeChoice.vue'
import './huahua-ui/theme-choice.css'
import { computed, provide, ref, onMounted, watch, watchEffect, nextTick } from 'vue'
import { storeToRefs } from 'pinia'
import {
  ElButton,
  ElColorPicker,
  localeContextKey,
  ElSelect,
  ElOption,
  ElInputNumber,
  ElDrawer,
  ElDialog,
  ElCheckbox,
  ElInput,
} from 'element-plus'
import {
  SlidersHorizontal,
  Settings2,
  Share2,
  Globe,
  Search,
  ChartNoAxesCombined,
  BookOpen,
  Check,
  ArrowDown,
  Columns3,
  PanelsTopLeft,
} from '@lucide/vue'
import { useSession, pinia, filterNames, standalone, publicState } from './session'
import Feedback from './Feedback.vue'
import { version } from '../../package.json'
import { language, languages, translate as t } from './language'
import { extra } from './data'
import { presets, dimensions, unique } from '../state.js'
import { aaTitle, aaDate, aaSource } from '../aa.js'
import { downloadData } from './io.js'
import FrontierChart from '../charts/FrontierChart.vue'
import Weights from './Weights.vue'
import Analysis from './Analysis.vue'
import Qualification from './Qualification.vue'
import { notes } from './notes'

import './styles'
import './workspace.css'
import './controls.css'
import zh from 'element-plus/es/locale/lang/zh-cn'
import en from 'element-plus/es/locale/lang/en'
import es from 'element-plus/es/locale/lang/es'
import pt from 'element-plus/es/locale/lang/pt'
import fr from 'element-plus/es/locale/lang/fr'
import ja from 'element-plus/es/locale/lang/ja'
import ru from 'element-plus/es/locale/lang/ru'

const locales: Record<string, typeof en> = { 'zh-CN': zh, en, es, pt, fr, ja, ru }
provide(
  localeContextKey,
  computed(() => locales[language.value] ?? en),
)

const props = defineProps<{ lang: string; page: number; base: string }>()
const store = useSession(pinia)
store.init(props)
function resetColors() {
  store.customAccent('')
  store.background = ''
}
const { state: s, view: v, page: current, card: c, selected, rows, warning } = storeToRefs(store)
const prefix = computed(() => (language.value === 'zh-CN' ? '' : language.value + '/'))
const route = (i: number) => props.base + prefix.value + (i ? 'global.html' : '')
const href = (i: number) => (standalone ? (i ? '#global' : '#gpt') : route(i))
const filters = ref(false),
  weights = ref(false),
  share = ref(false),
  search = ref(''),
  review = ref(location.hash === '#sources')
const link = computed(
  () =>
    (standalone ? location.href.split('#')[0] : new URL(route(current.value), location.href).href) +
    '#s=' +
    encodeURIComponent(JSON.stringify(publicState(s.value, selected.value))),
)
const inspected = ref('')
provide('inspectConfig', (id: string) => {
  const index = v.value.points.some((p: any) => p.id === id) ? current.value : 1 - current.value
  if (
    (index === current.value || s.value.paired) &&
    store.views[index].points.some((p: any) => p.id === id)
  )
    inspect(id, index)
  else store.pick(id)
})
function inspect(id: string, index: number) {
  if (current.value !== index) {
    s.value.tab = index
    history.replaceState(null, '', href(index))
    search.value = ''
  }
  store.pick(id)
  inspected.value = id
}
const active = computed(() => Object.keys(filterNames).filter((k) => c.value[k]))
const list = computed(() =>
  v.value.eligible.filter((p: any) => p.id.toLowerCase().includes(search.value.trim().toLowerCase())),
)
const highlight = computed(() => (search.value ? list.value.map((p: any) => p.id) : []))
const options = (key: string) =>
  key === 'grade'
    ? ['A', 'B', 'C', 'D', 'N/A']
    : unique(
        v.value.subset
          .filter((r: any) => current.value || r.vendor === 'OpenAI')
          .map((r: any) => r[key]),
      ).sort()
const panels = computed(() =>
  (s.value.paired ? [0, 1] : [current.value]).map((index) => {
    const view = index === current.value ? v.value : store.views[index]
    const stats = [
      ['预算内最高分', view.best],
      ['Sweet Spot · 拐点', view.knees],
      ['最高分', view.eligible.slice(0, 1)],
    ]
    return { index, view, stats }
  }),
)
const cost = (p: any, usd = v.value.usd) => (usd ? '$' : '') + p.cost.toFixed(3) + (usd ? '' : '×')

const controls = {
  only: '仅前沿',
  labels: '标签',
  lines: '档位连线',
  log: '对数轴',
  errors: '误差',
  ultra: 'ultra 专区',
}
function go(id: string) {
  const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
  document.getElementById(id)?.scrollIntoView({ block: 'start', behavior })
}
const rankPositions = new WeakMap<HTMLElement, { width: string; left: string; top: string }>()
watch(list, () => {
  // Capture every cell before the first leaving row is removed from grid flow.
  for (const el of document.querySelectorAll<HTMLElement>('.ranklist > button, .ranklist > p')) {
    rankPositions.set(el, {
      width: el.offsetWidth + 'px',
      left: el.offsetLeft + 'px',
      top: el.offsetTop + 'px',
    })
  }
})
function leaveRank(el: Element) {
  if (!(el instanceof HTMLElement)) return
  Object.assign(el.style, rankPositions.get(el))
  el.inert = true
}
function restoreRank(el: Element) {
  if (!(el instanceof HTMLElement)) return
  Object.assign(el.style, { width: '', left: '', top: '' })
  el.inert = false
}
async function sources() {
  review.value = true
  await nextTick()
  document.getElementById('review')?.focus({ preventScroll: true })
  go('review')
}
function closeSources() {
  review.value = false
  document.getElementById('open-sources')?.focus({ preventScroll: true })
  go('status')
}
function switchPage(event: MouseEvent, i: number) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  s.value.tab = i
  search.value = ''
  review.value = false
  history.pushState(null, '', href(i))
  document.querySelector('.desk > main')?.scrollTo(0, 0)
}
watch(language, () => {
  if (!standalone) history.replaceState(null, '', route(current.value) + location.hash)
})
watchEffect(() => {
  document.title =
    t(current.value ? '全球模型' : 'GPT 系列') + ' · LLM Pareto Frontier · ' + t('大模型性价比前沿')
})
function syncRoute() {
  window.dispatchEvent(
    new CustomEvent('frontier-route', { detail: { page: current.value, lang: language.value } }),
  )
}
watch([current, language], syncRoute, { flush: 'post' })
onMounted(() => {
  // Both the online Astro footer and offline license disclosure are
  // siblings of the Vue root until hydration. Keep them in reading order.
  const supplement = document.querySelector(standalone ? 'body > details' : '#platform-footer')
  if (supplement) {
    supplement.classList.add('sheet')
    document.querySelector('.desk > main')?.append(supplement)
  }
  syncRoute()
  if (!standalone && current.value !== props.page)
    history.replaceState(null, '', route(current.value) + location.hash)
  if (review.value) sources()
  addEventListener('popstate', () => {
    const hash = location.hash
    s.value.tab = Number(standalone ? hash === '#global' : location.pathname.endsWith('global.html'))
    if (hash === '#aa') store.task(aaTitle)
    if (hash === '#sources') sources()
    if (hash.startsWith('#s='))
      try {
        store.load(decodeURIComponent(hash.slice(3)), true)
      } catch {
        warning.value = '未识别保存的配置，已载入公开默认值。'
      }
  })
  import('./glass')
})
</script>
<template>
  <div class="desk">
    <header class="lens">
      <h1 :title="t('大模型性价比前沿')">
        <ChartNoAxesCombined :size="25" />Frontier<span> / LLM</span>
      </h1>
      <nav id="tabs" :aria-label="t('模型范围')">
        <a
          v-for="(name, i) in ['GPT 系列', '全球模型']"
          :key="i"
          :href="href(i)"
          :aria-current="current === i ? 'page' : undefined"
          @click="switchPage($event, i)"
          >{{ t(name) }}</a
        >
      </nav>
      <div class="actions">
        <a
          v-if="!standalone"
          class="library"
          :aria-label="t('模型库')"
          :href="props.base + prefix + 'models/'"
          ><BookOpen :size="16" /><span>{{ t('模型库') }}</span></a
        >
        <ElSelect
          id="language"
          v-model="language"
          class="language-select"
          popper-class="language-menu"
          :aria-label="t('语言')"
        >
          <template #prefix><Globe :size="16" aria-hidden="true" /></template>
          <ElOption v-for="(name, key) in languages" :key="key" :value="key" :label="name">
            <span :lang="key" :data-language="key">{{ name }}</span>
          </ElOption>
        </ElSelect>
        <ThemeChoice
          v-model="store.theme"
          :labels="[
            language === 'zh-CN' ? '明' : t('明亮'),
            language === 'zh-CN' ? '暗' : t('深色'),
            'OLED',
            t('主题'),
          ]"
        />
        <span id="art-menu"></span>
        <ElButton id="share" :aria-label="t('分享配置')" :title="t('分享配置')" @click="share = true">
          <Share2 :size="16" />
        </ElButton>
      </div>
    </header>
    <main class="reader" tabindex="0">
      <article :id="'c' + current">
        <div id="toolbar" class="sheet">
          <ElSelect
            filterable
            :aria-label="t('任务基准')"
            :model-value="c.bench"
            @change="store.task"
            class="task"
            :fit-input-width="false"
            ><ElOption v-for="b in store.benches" :key="b" :label="t(b)" :value="b"
          /></ElSelect>
          <ElSelect
            :aria-label="t('预设')"
            :data-value="s.preset"
            :model-value="s.preset"
            @change="store.preset"
            class="preset"
            ><ElOption
              v-for="p in [...Object.keys(presets), '自定义']"
              :key="p"
              :label="t(p)"
              :value="p"
          /></ElSelect>
          <label class="budget" :title="t('预算')"
            ><span>{{ t('预算') }}</span
            ><ElInputNumber
              :model-value="c.budget"
              :aria-label="t('预算')"
              :min="0"
              :step="0.1"
              :max="1e9"
              controls-position="right"
              @update:model-value="c.budget = $event ?? 0"
            /><ElButton
              :aria-label="t('成本单位')"
              :title="t('成本单位')"
              :disabled="c.bench === '综合'"
              @click="c.usd = !c.usd"
            >
              {{ v.usd ? '$' : '×' }}
            </ElButton></label
          >
          <div class="inline-opts">
            <ElCheckbox v-model="c.within">{{ t('仅预算内') }}</ElCheckbox>
            <ElCheckbox v-model="s.w.multi">{{ t('综合限多源') }}</ElCheckbox>
            <ElCheckbox v-model="s.log">{{ t('对数轴') }}</ElCheckbox>
          </div>
          <div class="tool-actions">
            <ElButton
              id="paired"
              :aria-label="t('并排对照')"
              :title="t('并排对照')"
              :aria-pressed="s.paired"
              @click="s.paired = !s.paired"
            >
              <PanelsTopLeft :size="16" /><span>{{ t('并排对照') }}</span>
            </ElButton>
            <ElButton id="filters" @click="filters = true" :aria-label="t('筛选')" :title="t('筛选')">
              <SlidersHorizontal :size="16" /><span>{{ t('筛选') }}</span
              >{{ active.length + Number(c.missingOnly) + Number(c.within) || '' }}
            </ElButton>
            <ElButton
              id="weights-open"
              @click="weights = true"
              :aria-label="t('调整权重')"
              :title="t('调整权重')"
            >
              <Settings2 :size="16" /><span>{{ t('调整权重') }}</span>
            </ElButton>
            <ElButton class="quick" @click="go('ranking')" :aria-label="t('排名')" :title="t('排名')">
              <Columns3 :size="17" />
            </ElButton>
            <ElButton class="quick" @click="go('selection')" :aria-label="t('对比')" :title="t('对比')">
              <ArrowDown :size="17" />{{ selected.size }}
            </ElButton>
          </div>
        </div>
        <Qualification v-model="inspected">
          <div class="work" :class="{ paired: s.paired }">
            <section
              v-for="{ index, view, stats } in panels"
              :key="index"
              class="graph sheet"
              :data-chart="index"
              :class="{ editing: s.paired && index === current }"
            >
              <div v-if="s.paired" class="panel-heading">
                <a
                  :href="href(index)"
                  :aria-current="current === index ? 'page' : undefined"
                  @click="switchPage($event, index)"
                  >{{ t(index ? '全球模型' : 'GPT 系列') }}</a
                >
                <span
                  >{{ t(view.c.bench) }} ·
                  {{
                    Object.keys(filterNames)
                      .map((k) => view.c[k])
                      .filter(Boolean)
                      .map(t)
                      .join(' · ') || t('全部候选')
                  }}</span
                >
                <span
                  >{{ t(view.c.within ? '仅预算内' : '预算') }} {{ view.usd ? '$' : ''
                  }}{{ view.c.budget }}{{ view.usd ? '' : '×' }}</span
                >
                <small
                  >{{ t('可绘制') }} {{ view.eligible.length }} · {{ t('前沿') }}
                  {{ view.front.length }}</small
                >
              </div>
              <div>
                <FrontierChart
                  :view="view"
                  :state="{ ...s, accent: store.activeAccent }"
                  :global="!!index"
                  :t="t"
                  :selected="selected"
                  :highlight="index === current ? highlight : []"
                  @pick="(id) => inspect(id, index)"
                  @add="(ids) => ids.forEach((id) => selected.add(id))"
                />
              </div>
              <div class="stats">
                <div v-for="[label, ps] in stats" :key="label">
                  <small>{{ t(label) }}</small><strong>{{
                    ps.map((p: any) => p.id).join(' / ') || '—'
                  }}</strong
                  ><span v-if="ps.length"
                    >{{ ps[0].score.toFixed(2) }} · {{ cost(ps[0], view.usd) }}</span
                  >
                </div>
              </div>
            </section>
            <aside id="ranking" class="sheet">
              <div class="ranktop">
                <strong
                  ><template v-if="s.paired">{{ t(current ? '全球模型' : 'GPT 系列') }} · </template
                  >{{ t('排名') }} · {{ search.trim() ? list.length + ' / ' : ''
                  }}{{ v.eligible.length }}</strong
                ><small>{{ v.front.length }} {{ t('个前沿点') }}</small>
                <ElButton v-if="selected.size" class="compare-link" @click="go('selection')">
                  {{ t('对比') }} · {{ selected.size }}
                </ElButton>
              </div>
              <ElInput
                v-model="search"
                clearable
                :prefix-icon="Search"
                :placeholder="t('搜索模型')"
                :aria-label="t('搜索模型')"
              />
              <TransitionGroup
                tag="div"
                name="rank"
                class="ranklist"
                @before-leave="leaveRank"
                @before-enter="restoreRank"
                @leave-cancelled="restoreRank"
              >
                <button
                  v-for="p in list"
                  :key="p.id"
                  :aria-pressed="selected.has(p.id)"
                  @click="inspect(p.id, current)"
                >
                  <span class="ordinal"
                    >{{ v.eligible.indexOf(p) + 1
                    }}<Check v-if="selected.has(p.id)" :size="13" aria-hidden="true"
                  /></span>
                  <span class="configuration"
                    >{{ p.id
                    }}<small
                      >{{ cost(p) }} · {{ p.grade }}
                      <b v-if="v.front.includes(p)">● {{ t('前沿') }}</b></small
                    ></span
                  >
                  <strong>{{ p.score.toFixed(2) }}</strong>
                </button>
                <p v-if="!list.length" key="empty">
                  {{ search.trim() && v.eligible.length ? t('搜索匹配') + ' · 0' : t('暂无可绘制配置') }}
                </p>
              </TransitionGroup>
            </aside>
          </div>
        </Qualification>
        <div class="overview-note sheet">
          <div class="status" id="status" aria-live="polite">
            <div>
              <b>{{ t(s.mode) }}</b> · 2026-12-15 – 2026-12-27 · {{ t('正式') }}
              {{ v.points.filter((p: any) => p.formal).length }} · {{ t('可绘制') }}
              {{ v.eligible.length }} ·
              {{
                s.w.multi
                  ? t('双轴多源') +
                    ' ' +
                    v.points.filter(
                      (p: any) => Object.keys(p.aOrg).length >= 2 && Object.keys(p.cOrg).length >= 2,
                    ).length
                  : t('含单源')
              }}
              · {{ t('当前公开数据未满足覆盖与来源上限。') }}
            </div>
            <div class="row">
              <ElButton @click="store.task(aaTitle)">{{ t('AA 对照') }}</ElButton><ElButton
                id="open-sources"
                :aria-expanded="review"
                :aria-controls="review ? 'review' : undefined"
                @click="sources"
              >
                {{ t('来源审阅') }}</ElButton
              ><ElButton
                v-for="kind in ['CSV', 'JSON']"
                :key="kind"
                @click="downloadData(kind, store.views, s, rows, extra, t)"
              >
                {{ kind }}
              </ElButton>
            </div>
          </div>
          <p v-if="warning">{{ t(warning) }}</p>
          <p v-if="dimensions.some((g) => !Object.values(s.w[g]).some(Boolean))">
            {{ t('存在全零权重，相关计算暂停。') }}
          </p>
          <div class="context">
            <span>◆ API {{ t('折算') }}&#x3000;● {{ t('账单或余额差') }}&#x3000;·&#x3000;</span>
            <template v-if="v.aa"
              ><a :href="aaSource">{{ aaTitle }} · {{ aaDate }} ↗</a></template
            >
            <template v-else-if="c.bench === '综合'">{{
              t('跨环境探索，按已有领域计算。勾选综合限多源时，两个轴各需至少两家机构。覆盖率见排名表。')
            }}</template>
            <template v-else
              >{{ v.subset[0]?.org }} · {{ v.subset[0]?.n }} {{ t('题') }} ·
              {{ t(v.usd ? '原榜均费' : '同任务费用比') }}</template
            >
            <span v-if="s.errors && !v.subset.some((r: any) => r.se || r.ci95HalfWidth)">{{
              t('无可绘制的同口径区间。')
            }}</span>
            <div
              v-if="
                (current || s.paired) &&
                s.cards[1].bench === '综合' &&
                s.w.multi &&
                store.views[1].eligible.length &&
                store.views[1].eligible.every((p: any) => p.vendor === 'OpenAI')
              "
            >
              {{ t('本批同时具备多源成绩和费用的配置都来自 OpenAI。')
              }}<ElButton @click="s.w.multi = false">{{ t('查看含单源的全球模型') }}</ElButton>
            </div>
          </div>
        </div>
      </article>
      <section v-if="current" id="flash" class="sheet overview-note">
        <strong>{{ t('独立评测 · 单独对照') }}</strong> · 2026-12-25
        <div class="flash-results">
          <div>
            <a href="https://artificialanalysis.ai/models/kimi-k3-2-flash">Kimi K3.2 Flash ↗</a> · Max
            <div>
              <a href="https://artificialanalysis.ai/leaderboards/models/"
                >Artificial Analysis Intelligence Index v5.1.1 ↗</a
              >
            </div>
            <b>44</b> · {{ t('任务成本') }} <b>US$1.64</b>
            <div>Kimi K3.1 Pro · Max · 43 · US$4.55</div>
          </div>
          <div>
            <a
              href="https://artificialanalysis.ai/models/comparisons/kimi-k3-2-flash-vs-deepseek-v4-1-flash"
              >DeepSeek V4.1 Flash 1214 ↗</a
            >
            · Max
            <div>Artificial Analysis Intelligence Index v5.1.1</div>
            <b>40</b> · {{ t('任务成本') }} <b>US$1.17</b>
          </div>
        </div>
      </section>
      <Analysis :review="review" @close="closeSources" />
      <Disclosure class="sheet">
        <template #summary>{{ t('方法与边界') }} · Pareto frontier</template>
        <p>{{ t('比较相同任务的能力与单次成本。越靠左上，花费越少、得分越高。') }}</p>
        <p v-for="note in notes" :key="note">{{ t(note) }}</p>
        <a href="https://github.com/HuaHua-Technophile/llm-pareto-frontier/blob/main/METHOD.md">{{
          t('校准、等级和验证细节 ↗')
        }}</a>
      </Disclosure>
      <footer class="sheet">
        <Feedback v-if="!standalone" :lang="language" />
        · Results by <a href="https://agents-last-exam.org/leaderboard">UC Berkeley RDI</a> and
        <a href="https://livebench.ai/">LiveBench</a> (sponsored by Abacus.AI) ·
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> ·
        <a href="https://github.com/HuaHua-Technophile/llm-pareto-frontier/blob/main/DATA.md"
          >selected and transformed</a
        ><br />
        LLM Pareto Frontier / v{{ version }} ·
        <a v-if="!standalone" :href="props.base + 'llm-pareto-frontier.html'" download>{{
          t('下载离线版')
        }}</a>
        ·
        <a
          :href="
            'https://github.com/HuaHua-Technophile/llm-pareto-frontier/blob/main/README' +
            (language === 'en' ? '' : '.' + language) +
            '.md'
          "
          >{{ t('项目说明 ↗') }}</a
        >
        · <a href="https://github.com/HuaHua-Technophile/llm-pareto-frontier">GitHub ↗</a> · JetBrains
        Mono / <a href="https://hyperos.mi.com/font/download">MiSans by Xiaomi</a> ·
        <a v-if="!standalone" :href="props.base + 'licenses.txt'">Licenses</a>
      </footer>
    </main>
    <ElDrawer
      class="filters-panel"
      v-model="filters"
      :title="t('筛选')"
      size="min(420px,100vw)"
      destroy-on-close
    >
      <div class="fields">
        <label
          >{{ t('证据集')
          }}<ElSelect v-model="s.mode" :aria-label="t('证据集')"
            ><ElOption
              v-for="x in ['探索', '扩展', '正式']"
              :key="x"
              :value="x"
              :label="t(x)" /></ElSelect
        ></label>
        <label v-for="(name, k) in filterNames" :key="k"
          >{{ t(name)
          }}<ElSelect
            :aria-label="t(name)"
            :model-value="c[k]"
            :placeholder="t('全部候选')"
            filterable
            clearable
            @update:model-value="c[k] = $event || ''"
            ><ElOption v-for="x in options(String(k))" :key="x" :value="x" :label="t(x)" /></ElSelect
        ></label>
        <ElButton @click="store.clear">{{ t('清除筛选') }}</ElButton>
      </div>
      <div class="checks">
        <ElCheckbox v-model="c.missingOnly">{{ t('仅缺测') }}</ElCheckbox>
        <ElCheckbox v-model="c.within">{{ t('仅预算内') }}</ElCheckbox>
        <ElCheckbox v-for="(name, k) in controls" :key="k" v-model="s[k]">{{ t(name) }}</ElCheckbox>
        <ElCheckbox v-model="s.w.estimates">{{ t('含折算费用') }}</ElCheckbox><ElCheckbox
          v-model="s.w.multi"
          >{{ t('综合限多源') }}</ElCheckbox
        >
      </div>
      <div class="fields">
        <label
          >{{ t('主题色')
          }}<ElColorPicker
            color-format="hex"
            :aria-label="t('主题色')"
            popper-class="color-options"
            :model-value="store.activeAccent || (s.theme === 'light' ? '#007665' : '#5de0be')"
            @update:model-value="store.customAccent($event?.toLowerCase() || '')" /></label
        ><label
          >{{ t('页面背景')
          }}<ElColorPicker
            color-format="hex"
            :aria-label="t('页面背景')"
            popper-class="color-options"
            :model-value="store.background || (s.theme === 'light' ? '#edf3f8' : '#000000')"
            @update:model-value="store.background = $event?.toLowerCase() || ''" /></label
        ><ElButton @click="resetColors">{{ t('恢复默认') }}</ElButton>
      </div>
    </ElDrawer>
    <ElDrawer
      class="weights-panel"
      v-model="weights"
      :title="t('研究权重')"
      size="min(680px,100vw)"
      destroy-on-close
      ><Weights
    /></ElDrawer>
    <ElDialog
      append-to-body
      class="share-panel"
      v-model="share"
      :title="t('分享配置')"
      width="min(540px,94vw)"
      ><p>{{ t('复制链接即可恢复当前设置') }}</p>
      <ElInput
        type="textarea"
        :rows="6"
        readonly
        :aria-label="t('分享链接')"
        :model-value="link"
        @focus="($event.target as HTMLTextAreaElement).select()"
      />
    </ElDialog>
  </div>
</template>
