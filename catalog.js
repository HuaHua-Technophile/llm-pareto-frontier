import { readFileSync } from 'node:fs'
const read = (name) =>
  JSON.parse(readFileSync(new URL('./data/' + name + '.json', import.meta.url), 'utf8'))
export const records = ['core', 'global', 'bughunt', 'ale', 'vals', 'reason'].flatMap(read)
export const excluded = read('core-extra')
export const reviews = ['work', 'code', 'agent', 'general'].flatMap((k) => read('review-' + k))
