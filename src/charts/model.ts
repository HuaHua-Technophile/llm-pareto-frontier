import { records } from '../ui/data'

export interface Point {
  id: string
  model: string
  vendor: string
  effort: string
  cost: number
  score: number
  estimated?: boolean
  grade: string
  domains: Record<string, number | null>
  aw: Record<string, number>
  cw: Record<string, number>
}
export interface RecordRow {
  date?: string
  url?: string
  id: string
  org: string
  bench: string
  usd?: number | null
  score: number | null
  minutes?: number | null
  success?: number | null
  repeats?: number
  n?: number
  ci95HalfWidth?: number
  se?: number
}
export type Translate = (key: string) => string
export interface ChartProps {
  global: boolean
  highlight?: string | string[]
  selected: Set<string>
  t: Translate
  view: {
    eligible: Point[]
    front: Point[]
    best: Point[]
    knees: Point[]
    c: { budget: number; bench: string }
    subset: RecordRow[]
    aa?: boolean
    usd: boolean
  }
  state: {
    only: boolean
    log: boolean
    lines: boolean
    labels: boolean
    errors: boolean
    theme: string
    mode: string
    accent?: string
  }
}
export const coordinate = (point: Point) => [point.cost, point.score]
export const group = (p: Point, global: boolean) => (global ? p.vendor : p.model)
const palette = [
  '#3187de',
  '#e07840',
  '#9365d8',
  '#119d84',
  '#d95084',
  '#799538',
  '#359abe',
  '#c84a4f',
  '#cc9623',
  '#606adb',
  '#ae7099',
  '#8b725b',
  '#12a7a8',
  '#ad5a31',
  '#7799cf',
]
const modelOrder = [...new Set<string>(records.filter((r) => r.vendor === 'OpenAI').map((r) => r.model))]
  .sort()
  .sort((a, b) => Number(a.includes(' / ')) - Number(b.includes(' / ')))
const vendorOrder = [...new Set<string>(records.map((r) => r.vendor))].sort()
export const visiblePoints = ({ state, view }: ChartProps) => (state.only ? view.front : view.eligible)
export const matches = (p: Point, highlight: ChartProps['highlight']) =>
  Array.isArray(highlight) ? highlight.includes(p.id) : p.id === highlight
export function groupsFor({ global }: ChartProps, points: Point[]) {
  const names = [...new Set(points.map((p) => group(p, global)))].sort()
  const order = global ? vendorOrder : modelOrder
  return new Map(
    names.map((name) => {
      const known = order.indexOf(name)
      // Imported configurations also retain the same color when another group is filtered out.
      const index =
        known >= 0
          ? known
          : Array.from(name).reduce((hash, ch) => (Math.imul(hash, 31) + ch.codePointAt(0)!) >>> 0, 0)
      return [name, palette[index % palette.length]]
    }),
  )
}
// Padding affects axis bounds only. Never alter values, including coincident points.
export function limits(values: number[], log = false) {
  const a = values.map((x) => (log ? Math.log(x) : x))
  const lo = Math.min(...a),
    hi = Math.max(...a)
  const margin = (hi - lo || (log ? 1 : Math.abs(lo) * 0.5 || 1)) * 0.105
  return log ? [Math.exp(lo - margin), Math.exp(hi + margin)] : [Math.max(0, lo - margin), hi + margin]
}
export function hits(
  points: Point[],
  project: (p: Point) => number[],
  x: number,
  y: number,
  radius: number,
) {
  return points
    .map((p) => {
      const [a, b] = project(p)
      return { p, d: Math.hypot(x - a, y - b) }
    })
    .filter(({ d }) => d <= radius)
    .sort((a, b) => a.d - b.d)
    .map(({ p }) => p)
}

export function display(n: number | null | undefined, digits = 2) {
  return n != null && Number.isFinite(n) ? n.toFixed(digits) : '—'
}
export function success(r: RecordRow, t: Translate) {
  const total = (r.n ?? 0) * (r.repeats ?? 1)
  if (r.success == null || !total) return t('未知')
  return r.success === 0
    ? t('无成功样本')
    : r.success + '/' + total + ' · ' + display((100 * r.success) / total, 1) + '%'
}
