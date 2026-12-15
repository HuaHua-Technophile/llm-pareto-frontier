const files = import.meta.glob(
  '../../data/{core,global,bughunt,ale,vals,reason,review-work,review-code,review-agent,review-general,core-extra}.json',
  { eager: true, import: 'default' },
) as Record<string, any[]>
const read = (name: string) => files['../../data/' + name + '.json']
export const records = ['core', 'global', 'bughunt', 'ale', 'vals', 'reason'].flatMap(read)
export const reviews = ['work', 'code', 'agent', 'general'].flatMap((k) => read('review-' + k))
export const extra = read('core-extra')
