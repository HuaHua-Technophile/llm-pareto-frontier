import { expect, it } from 'vitest'
import { language, translate } from './language'
import dictionaries from './dictionaries'

it('switches literal dictionaries without losing whitespace or unknown labels', () => {
  for (const [path, dict] of Object.entries(dictionaries)) {
    language.value = path.split('/').pop()!.split('.')[0]
    expect(translate(' 估算费用 ')).toBe(' ' + dict['估算费用'] + ' ')
    expect(translate('未收录词条')).toBe('未收录词条')
  }
  language.value = 'zh-CN'
  expect(translate('估算费用')).toBe('估算费用')
})
