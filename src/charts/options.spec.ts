import { describe, it, expect } from 'vitest'
import { analyze } from '../engine.js'
import { coordinate, hits, limits, type Point, type ChartProps } from './model'
import { options, xWindow } from './options'
import { basic } from './core'
const point = (id: string, cost: number, score: number): Point => ({
  id,
  cost,
  score,
  model: id,
  vendor: 'sample',
  effort: 'high',
  domains: {},
  grade: 'D',
  aw: {},
  cw: {},
})
const pair = [point('first', 1, 20), point('second', 1, 20)]
const extra = [point('dominated', 2, 19), point('third', 2, 75), point('fourth', 9, 90)]
const theme = { panel: '#fff', accent: '#00a', text: '#333', line: '#eee', muted: '#555' }
function chart(eligible: Point[], log: boolean, exporting = false) {
  const view = {
    eligible,
    ...analyze(eligible, 2),
    c: { budget: 2, bench: '综合' },
    usd: false,
    subset: [],
  }
  const props: ChartProps = {
    view,
    global: false,
    t: (k) => k,
    selected: new Set(),
    state: {
      log,
      labels: true,
      lines: true,
      errors: true,
      only: false,
      theme: 'light',
      mode: '探索',
    },
  }
  return options(props, theme, 900, [], false, exporting) as {
    series: {
      type: string
      data: { value: number[]; itemStyle: { color: string } }[]
      smooth?: boolean
    }[]
    title: { text: string; textStyle: { rich?: Record<string, { color: string }> } }[]
    grid: { bottom: number }
  }
}
describe('frontier geometry', () => {
  it('keeps plotted coordinates and tooltips stationary during interactive updates', () => {
    expect(basic(theme).animation).toBe(false)
    expect(basic(theme).tooltip.transitionDuration).toBe(0)
  })
  it('retains all coincident candidates in both the frontier and hit list', () => {
    expect(hits([...pair, ...extra], coordinate, 1, 20, 0.1)).toEqual(pair)
    expect(chart(pair, true).series[1].data).toEqual([
      [1, 20],
      [1, 20],
    ])
  })
  it.each([true, false])('keeps exact engine coordinates without smoothing (log=%s)', (log) => {
    const eligible = [...pair, ...extra]
    const [scatter, front] = chart(eligible, log).series
    expect(scatter.data.map((d) => d.value)).toEqual(eligible.map(coordinate))
    expect(front.smooth).toBe(false)
    expect(front.data).toEqual([
      [1, 20],
      [1, 20],
      [2, 75],
      [9, 90],
    ])
    const [lo, hi] = limits([0.05], log)
    expect(lo).toBeLessThan(0.05)
    expect(lo).toBeGreaterThan(0)
    expect(hi).toBeGreaterThan(0.05)
    expect(chart([point('solo', 0.05, 0)], log).series[0].data[0].value).toEqual([0.05, 0])
  })
  it('keeps geometric midpoint invariant when zooming the logarithmic cost axis', () => {
    const points = [point('a', 0.1, 1), point('b', 10, 80)]
    const [min, max] = xWindow(points, true, { start: 25, end: 75 })
    expect(min * max).toBeCloseTo(1, 12)
  })
  it('clears all traces for empty evidence', () => expect(chart([], true).series).toEqual([]))
  it('preserves categorical colors across model filtering, including imported models', () => {
    const luna = point('GPT-6 Luna', 1, 60)
    const astra = point('GPT-6.3 Astra', 2, 80)
    const imported = point('Imported model', 3, 90)
    const all = chart([luna, astra, imported], true).series[0].data.map((d) => d.itemStyle.color)
    expect(new Set(all.slice(0, 2)).size).toBe(2)
    expect(chart([astra, imported], true).series[0].data.map((d) => d.itemStyle.color)).toEqual(
      all.slice(1),
    )
  })
  it('includes the same group symbols, estimated costs and budget in downloaded graphics', () => {
    const pointWithEstimate = { ...point('GPT-6 Luna', 1, 75), estimated: true }
    const exported = chart([pointWithEstimate], true, true)
    const legend = exported.title.at(-1)!
    expect(legend.text).toContain('GPT-6 Luna')
    expect(legend.text).toContain('估算费用')
    expect(legend.text).toContain('虚线预算')
    expect(legend.textStyle.rich?.group0.color).toBe(exported.series[0].data[0].itemStyle.color)
    expect(exported.grid.bottom).toBeGreaterThan(chart([pointWithEstimate], true).grid.bottom)
  })
})
