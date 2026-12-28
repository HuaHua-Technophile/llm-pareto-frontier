import dictionaries from './dictionaries'
import { ref } from 'vue'
export const languages = {
  'zh-CN': '简体中文',
  en: 'English',
  es: 'Español',
  pt: 'Português',
  fr: 'Français',
  ja: '日本語',
  ru: 'Русский',
}
export const language = ref('zh-CN')
export function translate(text: string): string {
  if (!text || language.value === 'zh-CN' || !/[一-龥]/.test(text)) return text
  const dict = dictionaries['../locales/' + language.value + '.json']
  if (!dict) return text
  const key = text.trim()
  if (Object.hasOwn(dict, key)) return text.replace(key, () => dict[key])
  const gap = language.value === 'ja' ? '' : ' '
  return text
    .replace(
      /[一-龥]+/g,
      (word, i) =>
        (/[a-z0-9]/i.test(text.charAt(i - 1)) ? gap : '') +
        (dict[word] ?? word) +
        (/[a-z0-9]/i.test(text.charAt(i + word.length)) ? gap : ''),
    )
    .replaceAll('，', ', ')
    .replaceAll('。', '. ')
    .replaceAll('、', ', ')
}
