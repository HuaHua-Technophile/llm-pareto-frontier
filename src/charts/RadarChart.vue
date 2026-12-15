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
    indicator: axes.value.map(({ name, value }) => ({
      name: name.slice(0, width < 360 ? 4 : 7) + '\n' + display(value, 0),
      max: 100,
      min: 0,
    })),
    radius: Math.max(35, Math.min(94, width / 2 - 70)),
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
    <div
      ref="plot"
      class="radar"
      role="img"
      :aria-label="axes.map((a) => a.name + ' ' + display(a.value)).join(' / ')"
    />
  </figure>
</template>
<style scoped>
figure {
  min-width: 0;
  margin: 0;
  text-align: center;
}
figcaption {
  font-size: 12px;
}
.radar {
  width: 100%;
  height: 288px;
}
</style>
