import { records } from '../ui/data'
import { fields } from '../state.js'
import audit from '../../docs/audit.json'
import { languages, sections, prefix, type Language, type Section } from './copy'

export type Row = {
  id: string
  model: string
  vendor: string
  bench: string
  org: string
  domain: keyof typeof fields
  notes: string
  url: string
  n: number
  effort: string
  date: string
  version: string
  estimated?: boolean
  score: number | null
  usd: number | null
}
export const rows: Row[] = records.filter((row: Row) => row.effort !== 'ultra')
const translations = import.meta.glob<Record<string, string>>('../locales/*.json', {
  eager: true,
  import: 'default',
})
export const translate = (lang: Language, key: string) =>
  lang === 'zh' ? key : (translations['../locales/' + lang + '.json']?.[key] ?? key)
export const snapshot = rows
  .map((row) => row.date)
  .sort()
  .at(-1)
export const unique = <T>(arr: T[]) => [...new Set(arr)]
export const model = (row: Pick<Row, 'model'>) => row.model.split(' / ')[0]
export const selectors = {
  models: model,
  providers: (r: Row) => r.vendor,
  benchmarks: (r: Row) => r.bench,
}
export type Group = keyof typeof selectors
export const slug = (name: string) =>
  name
    .toLowerCase()
    .replaceAll(' ', '_')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-$/, '')
export function names(group: Group, list = rows) {
  return unique(list.map(selectors[group])).sort()
}
export function pathList() {
  const result = []
  for (const lang of Object.keys(languages) as Language[]) {
    const path = (section: Section, item?: string) => {
      const route = section ? section + '/' + (item ? slug(item) + '/' : '') : ''
      return {
        params: { path: (prefix(lang) + route).slice(0, -1) || undefined },
        props: { lang, section, item, route },
      }
    }

    for (const section of sections) {
      result.push(path(section))
      if (section in selectors) {
        const values = names(section as Group)
        if (unique(values.map(slug)).length !== values.length)
          throw Error('Slug collision in ' + section)
        for (const item of values) result.push(path(section, item))
      }
    }
  }
  return result
}
export { audit, fields }
