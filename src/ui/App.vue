<script setup lang="ts">
import { computed, ref, onMounted, watch, watchEffect, nextTick } from 'vue'
import { storeToRefs } from 'pinia'
import { ElSelect, ElOption, ElInputNumber, ElDrawer, ElDialog, ElCheckbox, ElInput } from 'element-plus'
import {
  SlidersHorizontal,
  Settings2,
  Share2,
  Globe,
  SunMoon,
  Search,
  ChartNoAxesCombined,
  BookOpen,
  Check,
  ArrowDown,
  Columns3,
} from '@lucide/vue'
import { useSession, pinia, filterNames, standalone, publicState } from './session'
import { language, languages, translate as t } from './language'
import { extra } from './data'
import { presets, dimensions, unique } from '../state.js'
import { aaTitle, aaDate, aaSource } from '../aa.js'
import { downloadData } from './io.js'
import FrontierChart from '../charts/FrontierChart.vue'
import Weights from './Weights.vue'
import Analysis from './Analysis.vue'
import { notes } from './notes'

import './styles'
import './workspace.css'

const props = defineProps<{ lang: string; page: number; base: string }>()
const store = useSession(pinia)
store.init(props)
const { state: s, view: v, page: current, card: c, selected, ev, rows, warning } = storeToRefs(store)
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
    'https://pareto.hua31.com/' +
    prefix.value +
    (current.value ? 'global.html' : '') +
    '#s=' +
    encodeURIComponent(JSON.stringify(publicState(s.value, selected.value))),
)
const active = computed(() => Object.keys(filterNames).filter((k) => c.value[k]))
const list = computed(() =>
  v.value.eligible.filter((p: any) => p.id.toLowerCase().includes(search.value.trim().toLowerCase())),
)
const highlight = computed(() => (search.value ? list.value.map((p: any) => p.id) : []))
const options = (key: string) =>
  key === 'grade'
    ? ['A', 'B', 'C', 'D']
    : unique(
        v.value.subset
          .filter((r: any) => current.value || r.vendor === 'OpenAI')
          .map((r: any) => r[key]),
      ).sort()
const stats = computed(() => [
  ['预算内最高分', v.value.best],
  ['Sweet Spot · 拐点', v.value.knees],
  ['最高分', v.value.eligible.slice(0, 1)],
])
const cost = (p: any) => (v.value.usd ? '$' : '') + p.cost.toFixed(3) + (v.value.usd ? '' : '×')
const axes = computed(() => ev.value.points.filter((p: any) => p.score != null && p.cost > 0))
const controls = {
  only: '仅前沿',
  labels: '标签',
  lines: '档位连线',
  log: '对数轴',
  errors: '误差',
  ultra: 'ultra 专区',
}
function go(id: string) {
  document.getElementById(id)?.scrollIntoView({ block: 'start' })
}
async function sources() {
  review.value = true
  await nextTick()
  go('review')
}
function switchPage(event: MouseEvent, i: number) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  s.value.tab = i
  search.value = ''
  review.value = false
  history.pushState(null, '', href(i))
  window.scrollTo(0, 0)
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
        store.load(decodeURIComponent(hash.slice(3)), false, true)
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
        <label class="native"
          ><Globe :size="16" /><select id="language" v-model="language" :aria-label="t('语言')">
            <option v-for="(name, key) in languages" :key="key" :value="key">{{ name }}</option>
          </select></label
        >
        <label class="native icon" :title="t('主题')"
          ><SunMoon :size="17" /><select v-model="store.theme" id="theme" :aria-label="t('主题')">
            <option
              v-for="(label, key) in { system: '跟随系统', light: '明亮', dark: '深色', oled: 'OLED' }"
              :key="key"
              :value="key"
            >
              {{ t(label) }}
            </option>
          </select></label
        >
        <button id="share" :aria-label="t('分享配置')" :title="t('分享配置')" @click="share = true">
          <Share2 :size="16" />
        </button>
      </div>
    </header>
    <main>
      <article :id="'c' + current">
        <div id="toolbar" class="lens">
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
          <label class="budget"
            ><span>{{ t('预算') }}</span
            ><ElInputNumber
              :model-value="c.budget"
              :aria-label="t('预算')"
              :min="0"
              :step="0.1"
              :max="1e9"
              controls-position="right"
              @update:model-value="c.budget = $event ?? 0"
            /><button
              :aria-label="t('成本单位')"
              :title="t('成本单位')"
              :disabled="c.bench === '综合'"
              @click="c.usd = !c.usd"
            >
              {{ v.usd ? '$' : '×' }}
            </button></label
          >
          <div class="inline-opts">
            <ElCheckbox v-model="s.w.multi">{{ t('综合限多源') }}</ElCheckbox>
            <ElCheckbox v-model="s.log">{{ t('对数轴') }}</ElCheckbox>
          </div>
          <div class="tool-actions">
            <button id="filters" @click="filters = true" :aria-label="t('筛选')">
              <SlidersHorizontal :size="16" /><span>{{ t('筛选') }}</span
              >{{ active.length || '' }}
            </button>
            <button id="weights-open" @click="weights = true" :aria-label="t('调整权重')">
              <Settings2 :size="16" /><span>{{ t('调整权重') }}</span>
            </button>
            <button class="quick" @click="go('ranking')" :aria-label="t('排名')">
              <Columns3 :size="17" />
            </button>
            <button class="quick" @click="go('selection')" :aria-label="t('对比')">
              <ArrowDown :size="17" />{{ selected.size }}
            </button>
          </div>
        </div>
        <div class="work">
          <section class="graph lens">
            <div>
              <FrontierChart
                :view="v"
                :state="{ ...s, accent: store.accent }"
                :global="!!current"
                :t="t"
                :selected="selected"
                :highlight="highlight"
                @pick="store.pick"
                @add="(ids) => ids.forEach((id) => selected.add(id))"
              />
            </div>
            <div class="stats">
              <div v-for="[label, ps] in stats" :key="label">
                <small>{{ t(label) }}</small><strong>{{
                  ps.map((p: any) => p.id).join(' / ') || '—'
                }}</strong
                ><span v-if="ps.length">{{ ps[0].score.toFixed(2) }} · {{ cost(ps[0]) }}</span>
              </div>
            </div>
          </section>
          <aside id="ranking" class="lens">
            <div class="ranktop">
              <button v-if="selected.size" class="compare-link" @click="go('selection')">
                {{ t('对比') }} · {{ selected.size }}
              </button>
              <strong v-else>{{ t('排名') }} · {{ v.eligible.length }}</strong
              ><small>{{ v.front.length }} {{ t('个前沿点') }}</small>
            </div>
            <ElInput
              v-model="search"
              clearable
              :prefix-icon="Search"
              :placeholder="t('搜索模型')"
              :aria-label="t('搜索模型')"
            />
            <div class="ranklist">
              <button
                v-for="p in list"
                :key="p.id"
                :aria-pressed="selected.has(p.id)"
                @click="store.pick(p.id)"
              >
                <span class="ordinal"
                  ><Check v-if="selected.has(p.id)" :size="14" /><template v-else>{{
                    v.eligible.indexOf(p) + 1
                  }}</template></span
                >
                <span class="configuration"
                  >{{ p.id
                  }}<small
                    >{{ cost(p) }} · {{ p.grade }}
                    <b v-if="v.front.includes(p)">● {{ t('前沿') }}</b></small
                  ></span
                >
                <strong>{{ p.score.toFixed(2) }}</strong>
              </button>
              <p v-if="!list.length">{{ t('暂无可绘制配置') }}</p>
            </div>
          </aside>
        </div>
        <div class="overview-note lens">
          <div class="status" id="status" aria-live="polite">
            <div>
              <b>{{ t(s.mode) }}</b> · {{ t('综合正式') }}
              {{ ev.points.filter((p: any) => p.formal).length }} · {{ t('可绘制') }} {{ axes.length }} ·
              {{
                s.w.multi
                  ? t('双轴多源') +
                    ' ' +
                    axes.filter(
                      (p: any) => Object.keys(p.aOrg).length >= 2 && Object.keys(p.cOrg).length >= 2,
                    ).length
                  : t('含单源')
              }}
              · {{ t('当前公开数据未满足覆盖与来源上限。') }}
            </div>
            <div class="row">
              <button @click="store.task(aaTitle)">{{ t('AA 对照') }}</button><button @click="sources">
                {{ t('来源审阅') }}</button
              ><button
                v-for="kind in ['CSV', 'JSON']"
                :key="kind"
                @click="downloadData(kind, store.views, s, rows, extra, t)"
              >
                {{ kind }}
              </button>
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
                current &&
                c.bench === '综合' &&
                s.w.multi &&
                v.eligible.length &&
                v.eligible.every((p: any) => p.vendor === 'OpenAI')
              "
            >
              {{ t('本批同时具备多源成绩和费用的配置都来自 OpenAI。')
              }}<button @click="s.w.multi = false">{{ t('查看含单源的全球模型') }}</button>
            </div>
          </div>
        </div>
      </article>
      <Analysis :review="review" @close="review = false" />
      <details class="lens">
        <summary>{{ t('方法与边界') }} · Pareto frontier</summary>
        <p>{{ t('比较相同任务的能力与单次成本。越靠左上，花费越少、得分越高。') }}</p>
        <p v-for="note in notes" :key="note">{{ t(note) }}</p>
        <a href="https://github.com/HuaHua-Technophile/llm-pareto-frontier/blob/main/METHOD.md">{{
          t('校准、等级和验证细节 ↗')
        }}</a>
      </details>
      <footer class="lens">
        Results by <a href="https://agents-last-exam.org/leaderboard">UC Berkeley RDI</a> and
        <a href="https://livebench.ai/">LiveBench</a> (sponsored by Abacus.AI) ·
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> ·
        <a href="https://github.com/HuaHua-Technophile/llm-pareto-frontier/blob/main/DATA.md"
          >selected and transformed</a
        ><br />
        LLM Pareto Frontier / v2.0.2 ·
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
    <ElDrawer v-model="filters" :title="t('筛选')" size="min(420px,100vw)" destroy-on-close>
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
        <button @click="store.clear">{{ t('清除筛选') }}</button>
      </div>
      <div class="checks">
        <ElCheckbox v-for="(name, k) in controls" :key="k" v-model="s[k]">{{ t(name) }}</ElCheckbox>
        <ElCheckbox v-model="s.w.estimates">{{ t('含折算费用') }}</ElCheckbox><ElCheckbox
          v-model="s.w.multi"
          >{{ t('综合限多源') }}</ElCheckbox
        >
      </div>
      <div class="fields">
        <label
          >{{ t('主题色')
          }}<input
            type="color"
            :value="store.accent || (s.theme === 'light' ? '#007665' : '#5de0be')"
            @input="store.accent = ($event.target as HTMLInputElement).value" /></label
        ><label
          >{{ t('页面背景')
          }}<input
            type="color"
            :value="store.background || (s.theme === 'light' ? '#edf3f8' : '#000000')"
            @input="store.background = ($event.target as HTMLInputElement).value" /></label
        ><button @click="store.accent = store.background = ''">{{ t('恢复默认') }}</button>
      </div>
    </ElDrawer>
    <ElDrawer v-model="weights" :title="t('研究权重')" size="min(680px,100vw)" destroy-on-close
      ><Weights
    /></ElDrawer>
    <ElDialog v-model="share" :title="t('分享配置')" width="min(540px,94vw)"
      ><p>{{ t('复制链接即可恢复当前设置。私有数据需另行载入。') }}</p>
      <textarea
        readonly
        :aria-label="t('分享链接')"
        :value="link"
        @focus="($event.target as HTMLTextAreaElement).select()"
      ></textarea>
    </ElDialog>
  </div>
</template>
