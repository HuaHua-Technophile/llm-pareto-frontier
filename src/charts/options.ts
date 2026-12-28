import { basic, font, type Theme } from './core'
import {
  limits,
  group,
  groupsFor,
  coordinate,
  display,
  success,
  type ChartProps,
  type Point,
} from './model'
import { fields } from '../state.js'
import { aaDate, aaTitle } from '../aa.js'

const order = ['low', 'medium', 'high', 'xhigh', 'extra-high', 'max']
const tick = (value: number) => String(Number(value.toPrecision(4)))
export const label = (p: Point) =>
  p.model
    .replace(/^GPT-6(?:\.\d+)? /, '')
    .replace(' / LB', '')
    .replace(/^Claude /, '') +
  ' ' +
  p.effort
export function details(props: ChartProps, p: Point) {
  const { view: v, t } = props
  const domain = (key: string) => t(fields[key as keyof typeof fields] || key)
  const share = (o: Record<string, number>) =>
    Object.entries(o)
      .map(([k, x]) => domain(k) + ' ' + display(x * 100, 1) + '%')
      .join(' · ')
  return [
    p.id + '   ' + p.grade + ' · ' + t(v.front.some((q) => q.id === p.id) ? '前沿' : '被支配'),
    display(p.score) +
      ' ' +
      t('分') +
      '    ' +
      (v.usd ? '$' + display(p.cost, 3) : display(p.cost, 3) + '×'),
    ...Object.entries(p.domains)
      .filter(([, x]) => x != null)
      .map(([k, x]) => domain(k) + ' ' + display(x)),
    t('能力') + ' ' + share(p.aw),
    t('费用') + ' ' + share(p.cw),
    ...v.subset
      .filter((r) => r.id === p.id)
      .map(
        (r) =>
          r.org + ' · ' + display(r.minutes) + ' ' + t('分钟') + ' · ' + t('成功') + ' ' + success(r, t),
      ),
    t('点击加入下方对比'),
  ].join('\n')
}
type Zoom = { start: number; end: number }
// ECharts 6 applies dataZoom percentages linearly even on log axes. Bind the
// gesture to a hidden percentage axis, then set the real logarithmic viewport.
// Scatter, line, tooltip and brush data stay in unmodified engine units.
export function xWindow(pts: Point[], log: boolean, zoom?: Zoom) {
  const bounds = limits(
    pts.map((p) => p.cost),
    log,
  )
  if (!log || !zoom) return bounds
  const [a, b] = bounds.map(Math.log)
  return [zoom.start, zoom.end].map((p) => Math.exp(a + ((b - a) * p) / 100))
}
export function options(
  props: ChartProps,
  c: Theme,
  width: number,
  zoom: Zoom[],
  mobile: boolean,
  exporting = false,
): import('echarts/core').EChartsCoreOption {
  const { view: v, state: s, t } = props
  const pts = s.only ? v.front : v.eligible
  const base = basic(c)
  if (!pts.length) return { ...base, series: [] }
  const dark = s.theme === 'dark' || s.theme === 'oled'
  const gold = dark ? '#ffc85a' : '#be7300'
  const groups = groupsFor(props)
  const color = (p: Point) => groups.get(group(p, props.global))
  const front = new Set(v.front.map((p) => p.id))
  const small = width < 600
  const fs = small ? 10 : width >= 1850 ? 15 : 12
  const axis = {
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: {
      hideOverlap: true,
      fontSize: fs,
      fontFamily: font,
      color: c.muted,
      formatter: tick,
    },
    splitLine: { lineStyle: { color: c.line, type: 'dashed' } },
  }
  const [xmin, xmax] = xWindow(pts, s.log, zoom[0])
  const [ymin, ymax] = limits(pts.map((p) => p.score))
  const path = (data: number[][], stroke: string, lineWidth = 1, opacity = 1, type = 'solid') => ({
    type: 'line',
    data,
    showSymbol: false,
    silent: true,
    smooth: false,
    clip: true,
    lineStyle: { color: stroke, width: lineWidth, opacity, type },
    tooltip: { show: false },
    z: 2,
  })
  const lines = [path(v.front.map(coordinate), c.accent, 2.5)]
  if (v.c.budget > 0)
    lines.push(
      path(
        [
          [v.c.budget, ymin],
          [v.c.budget, ymax],
        ],
        gold,
        1.6,
        1,
        'dashed',
      ),
    )
  if (s.lines)
    for (const model of new Set(pts.map((p) => p.model))) {
      const a = pts
        .filter((p) => p.model === model)
        .sort((p, q) => order.indexOf(p.effort) - order.indexOf(q.effort))
      if (a.length > 1) lines.push(path(a.map(coordinate), color(a[0])!, 1.3, 0.42))
    }
  if (s.errors && v.c.bench !== '综合')
    for (const p of pts) {
      const row = v.subset.find((r) => r.id === p.id),
        err = row?.ci95HalfWidth ?? row?.se
      if (err)
        lines.push(
          path(
            [
              [p.cost, p.score - err],
              [p.cost, p.score + err],
            ],
            color(p)!,
            1.4,
          ),
        )
    }
  const rings = (points: Point[], size: number, stroke: string) => ({
    type: 'scatter',
    silent: true,
    z: 3,
    symbolSize: size,
    itemStyle: { color: 'transparent', borderWidth: 1.8, borderColor: stroke, opacity: 1 },
    data: points.map(coordinate),
    tooltip: { show: false },
  })
  const heading = v.aa ? aaTitle : t(v.c.bench === '综合' ? '能力指数 ↑' : '任务分 ↑')
  const xTitle =
    (v.aa
      ? v.usd
        ? 'Cost per Task (USD)'
        : 'Cost per Task / Sol medium'
      : v.usd
        ? t('任务均费 · USD')
        : t('任务成本') + ' · Sol medium = 1×') + (s.log ? '  / log' : '')
  const xTitleWidth = width - (small ? 66 : 92)
  const xTitleLines = Math.max(
    1,
    Math.ceil(
      Array.from(xTitle).reduce((n, ch) => n + (ch.codePointAt(0)! > 255 ? fs : fs * 0.67), 0) /
        xTitleWidth,
    ),
  )
  const frame = { ...grid(width, !!v.aa), bottom: 48 + (xTitleLines - 1) * (fs + 3) }
  const titles = [
    {
      text: heading,
      left: 0,
      top: 1,
      textStyle: {
        color: c.text,
        fontWeight: 500,
        fontSize: v.aa && small ? 10 : fs + 1,
        fontFamily: font,
      },
    },
    {
      text: v.aa ? aaDate + ' · ' + t(props.global ? '全球选样' : 'GPT 选样') + ' · D' : t('↖ 理想区域'),
      right: 0,
      top: v.aa && small ? 18 : 1,
      textStyle: { color: c.muted, fontWeight: 400, fontSize: fs, fontFamily: font },
    },
  ]
  if (exporting) {
    const inputs = v.subset.filter((r) =>
      pts.some((p) => r.id === p.id && (p.aw[r.bench] || p.cw[r.bench])),
    )
    const orgs = [...new Set(inputs.map((r) => (r.org === 'AA' ? 'Artificial Analysis' : r.org)))]
    const dates = [...new Set(inputs.flatMap((r) => (r.date ? [r.date] : [])))].sort()
    const caption = [
      t(props.global ? '全球模型' : 'GPT 系列'),
      t(v.c.bench),
      t(s.mode),
      v.aa ? aaDate : [...new Set([dates[0], dates.at(-1)])].filter(Boolean).join(' – '),
      t('预算') + ' ' + (v.usd ? '$' : '') + v.c.budget + (v.usd ? '' : '×'),
      ...orgs,
    ].join('  /  ')
    const legendEntries = [
      '{front|━ ◎} ' + t('前沿 / 双圈拐点'),
      ...(v.c.budget > 0 ? ['{budget|┆ ○} ' + t('虚线预算 / 金圈最优')] : []),
      ...(pts.some((p) => p.estimated) ? ['◆ ' + t('估算费用')] : []),
      ...(pts.some((p) => props.selected.has(p.id)) ? ['{front|○} ' + t('已选')] : []),
      ...(pts.some((p) =>
        Array.isArray(props.highlight) ? props.highlight.includes(p.id) : p.id === props.highlight,
      )
        ? ['◯ ' + t('搜索匹配')]
        : []),
      ...Array.from(groups, ([name], i) => `{group${i}|●} ${name}`),
    ]
    const legendRows: string[][] = [[]]
    let rowWidth = 0
    for (const entry of legendEntries) {
      const textWidth =
        Array.from(entry.replace(/\{\w+\|([^}]+)\}/g, '$1')).reduce(
          (n, ch) => n + (ch.codePointAt(0)! > 255 ? fs : fs * 0.7),
          0,
        ) +
        fs * 3
      if (rowWidth && rowWidth + textWidth > width - 24) {
        legendRows.push([])
        rowWidth = 0
      }
      legendRows.at(-1)!.push(entry)
      rowWidth += textWidth
    }
    const legend = legendRows.map((row) => row.join('   ')).join('\n')
    const rich = {
      front: { color: c.accent },
      budget: { color: gold },
      ...Object.fromEntries(Array.from(groups, ([, color], i) => ['group' + i, { color }])),
    }
    const captionLines = Math.max(1, Math.ceil((caption.length * fs * 0.82) / width))
    const legendHeight = legendRows.length * (fs + 6)
    return {
      ...options(props, c, width, zoom, mobile),
      backgroundColor: c.panel,
      title: [
        ...titles,
        {
          bottom: legendHeight + 6,
          left: 0,
          text: caption,
          textStyle: {
            color: c.muted,
            fontFamily: font,
            fontWeight: 400,
            fontSize: fs,
            width: width - 16,
            overflow: 'break',
          },
        },
        {
          bottom: 0,
          left: 0,
          text: legend,
          textStyle: {
            color: c.muted,
            fontFamily: font,
            fontWeight: 400,
            fontSize: fs,
            width: width - 16,
            overflow: 'break',
            lineHeight: fs + 6,
            rich,
          },
        },
      ],
      grid: {
        ...frame,
        bottom: frame.bottom + 14 + captionLines * (fs + 6) + legendHeight,
      },
    }
  }
  return {
    ...base,
    title: titles,
    grid: frame,
    tooltip: {
      ...base.tooltip,
      trigger: 'item',
      show: !mobile,
      className: 'frontier-tip',
      enterable: true,
      extraCssText:
        'background-color:var(--popup-fill);max-width:95%;white-space:pre-line;overflow-wrap:anywhere',
      renderMode: 'html',
      formatter: ({ dataIndex }: { dataIndex: number }) => {
        const point = pts[dataIndex]
        if (!point) return ''
        const node = document.createElement('div')
        const [heading, summary, ...lines] = details(props, point).split('\n')
        const title = document.createElement('strong')
        title.textContent = heading
        title.style.cssText = 'display:block;white-space:normal;overflow-wrap:anywhere'
        const metrics = document.createElement('div')
        metrics.textContent = summary
        metrics.style.cssText = 'font-weight:600;color:var(--accent);margin:2px 0 4px'
        node.append(title, metrics, document.createTextNode(lines.join('\n')))
        node.style.cssText =
          'max-height:17rem;overflow:auto;white-space:pre-line;max-width:min(420px,80vw);line-height:1.55'
        const links = document.createElement('div')
        links.style.cssText = 'margin-top:5px;white-space:normal'
        for (const row of v.subset) {
          if (row.id !== point.id || !row.url?.startsWith('https://')) continue
          const link = document.createElement('a')
          link.href = row.url
          link.target = '_blank'
          link.rel = 'noopener noreferrer'
          link.textContent = t(row.bench) + ' ↗'
          link.style.cssText = 'display:inline-block;margin-right:10px;color:var(--accent)'
          links.append(link)
        }
        node.append(links)
        return node
      },
    },
    xAxis: [
      {
        ...axis,
        type: s.log ? 'log' : 'value',
        logBase: width < 420 ? 4 : 2,
        min: xmin,
        max: xmax,
        splitNumber: Math.min(15, Math.floor(width / 90)),
        name: xTitle,
        nameLocation: 'middle',
        nameGap: 28,
        nameTextStyle: {
          color: c.muted,
          fontFamily: font,
          fontSize: fs,
          width: xTitleWidth,
          overflow: 'break',
          lineHeight: fs + 3,
        },
      },
      { type: 'value', min: 0, max: 100, show: false },
    ],
    yAxis: {
      ...axis,
      type: 'value',
      min: ymin,
      max: ymax,
      splitNumber: 6,
      axisLabel: {
        ...axis.axisLabel,
        formatter: (value: number) => (value > 100 || value < 0 ? '' : tick(value)),
      },
    },
    dataZoom: ['x', 'y'].map((axis, i) => ({
      type: 'inside',
      [axis + 'AxisIndex']: axis === 'x' && s.log ? 1 : 0,
      filterMode: 'none',
      zoomOnMouseWheel: true,
      moveOnMouseMove: !s.log || mobile,
      preventDefaultMouseMove: !mobile,
      minSpan: 0.1,
      throttle: 16,
      ...zoom[i],
    })),
    brush: {
      toolbox: [],
      brushMode: 'single',
      brushType: 'rect',
      seriesIndex: 0,
      xAxisIndex: 0,
      yAxisIndex: 0,
      brushStyle: { color: c.accent, opacity: 0.15, borderWidth: 1, borderColor: c.accent },
    },
    toolbox: { show: false },
    series: [
      {
        name: 'models',
        type: 'scatter',
        z: 5,
        clip: true,
        emphasis: { scale: 1.45 },
        label: {
          show: s.labels,
          fontSize: fs,
          fontFamily: font,
          color: c.text,
          textBorderColor: c.panel,
          textBorderWidth: 3,
          opacity: 1,
          distance: 9,
        },
        labelLayout: { hideOverlap: true },
        data: pts.map((p) => ({
          name: p.id,
          value: coordinate(p),
          symbol: p.estimated ? 'diamond' : 'circle',
          symbolSize: front.has(p.id) ? 14 : 11,
          itemStyle: {
            color: color(p),
            opacity: front.has(p.id) ? 1 : 0.78,
            borderColor: c.panel,
            borderWidth: 1.5,
          },
          label: {
            formatter: () => label(p),
            position: p.cost > (s.log ? Math.sqrt(xmin * xmax) : (xmin + xmax) / 2) ? 'left' : 'right',
          },
        })),
      },
      ...lines,
      rings(v.knees, 20, c.accent),
      rings(v.knees, 26, c.accent),
      rings(v.best, 20, gold),
      rings(
        pts.filter((p) =>
          Array.isArray(props.highlight) ? props.highlight.includes(p.id) : p.id === props.highlight,
        ),
        38,
        c.text,
      ),
      rings(
        pts.filter((p) => props.selected.has(p.id)),
        32,
        c.accent,
      ),
    ],
  }
}
function grid(width: number, aa: boolean) {
  return {
    left: width < 600 ? 46 : 58,
    right: width < 600 ? 21 : 34,
    top: width < 600 && aa ? 54 : 36,
    bottom: 48,
    outerBoundsMode: 'none',
  }
}
