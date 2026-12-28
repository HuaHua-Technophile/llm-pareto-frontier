<script setup lang="ts">
import { computed } from 'vue'
import { basic, usePlot, font } from './core'
import { display, type Translate } from './model'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { RadarChart } from 'echarts/charts'
use([CanvasRenderer, RadarChart])
const props = defineProps<{
  point: { id: string; domains: Record<string, number | null> }
  fields: Record<string, string>
  t: Translate
}>()
const axes = computed(() =>
  Object.entries(props.fields).map(([key, name]) => ({
    name: props.t(name),
    value: props.point.domains[key],
  })),
)
const { plot } = usePlot((c, width) => ({
  ...basic(c),
  radar: {
    indicator: axes.value.map(({ value }, i) => ({
      name: String(i + 1),
      color: value == null ? c.muted : c.text,
      max: 100,
      min: 0,
    })),
    radius: Math.max(26, Math.min(74, (width - 28) / 2)),
    splitNumber: 4,
    axisName: { fontFamily: font, fontSize: 11, color: c.text, lineHeight: 15 },
    axisNameGap: 7,
    splitLine: { lineStyle: { color: c.line } },
    axisLine: { lineStyle: { color: c.line } },
    splitArea: { show: false },
  },
  series: [
    {
      type: 'radar',
      lineStyle: { width: 3, color: c.accent },
      symbolSize: 4,
      itemStyle: { color: c.accent },
      // A separate spoke per observed domain. Missing values have no plotted spoke.
      data: axes.value.flatMap(({ name, value }, i) =>
        value == null
          ? []
          : [
              {
                name,
                value: axes.value.map((_, j) => (i === j ? value : 0)),
                tooltip: { formatter: () => name + '   ' + display(value) },
              },
            ],
      ),
    },
  ],
}))
</script>
<template>
  <figure>
    <figcaption>{{ point.id }}</figcaption>
    <div class="radar-body">
      <div ref="plot" class="radar" aria-hidden="true" />
      <dl class="domain-values">
        <template v-for="(a, i) in axes" :key="i">
          <dt>
            <b aria-hidden="true">{{ i + 1 }}</b><span>{{ a.name }}</span>
          </dt>
          <dd :class="{ missing: a.value == null }">{{ display(a.value, 1) }}</dd>
        </template>
      </dl>
    </div>
  </figure>
</template>
<style scoped>
figure {
  min-width: 0;
  margin: 0;
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 8px;
}
figcaption {
  font-size: 13px;
  font-weight: 600;
  padding-bottom: 5px;
  text-align: center;
  overflow-wrap: anywhere;
}
.radar-body {
  display: grid;
  grid-template-columns: minmax(95px, 0.9fr) minmax(0, 1.35fr);
  align-items: center;
  gap: 6px;
}
.domain-values {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 5px 6px;
  margin: 0;
  font-size: 11px;
  line-height: 1.35;
}
.domain-values dt {
  display: flex;
  gap: 4px;
  align-items: baseline;
  overflow-wrap: anywhere;
}
.domain-values b {
  flex: none;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.domain-values dd {
  margin: 0;
  text-align: end;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}
.domain-values .missing {
  color: var(--muted);
  font-weight: 400;
}
.radar {
  width: 100%;
  height: 176px;
}
</style>
