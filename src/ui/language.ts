import { createI18n } from 'vue-i18n'
export const languages = {
  'zh-CN': '简体中文',
  en: 'English',
  es: 'Español',
  pt: 'Português',
  fr: 'Français',
  ja: '日本語',
  ru: 'Русский',
}
const dictionaries = import.meta.glob('../locales/*.json', { eager: true, import: 'default' }) as Record<
  string,
  Record<string, string>
>
const messages: Record<string, any> = { 'zh-CN': {} }
for (const [path, dict] of Object.entries(dictionaries)) {
  const code = path.split('/').pop()!.split('.')[0]
  messages[code] = Object.fromEntries(Object.entries(dict).map(([key, text]) => [key, () => text]))
}
const i18n = createI18n({
  legacy: false,
  locale: 'zh-CN',
  fallbackLocale: false,
  messages,
  messageResolver: (dict: any, key: string) => dict[key] ?? null,
})
const composer = i18n.global as unknown as {
  locale: import('vue').Ref<string>
  te(k: string): boolean
  t(k: string): string
}
export const language = composer.locale
export function translate(text: string): string {
  if (!text || language.value === 'zh-CN' || !/[一-龥]/.test(text)) return text
  const lookup = (k: string) => (composer.te(k) ? composer.t(k) : k)
  const key = text.trim()
  if (composer.te(key)) return text.replace(key, () => lookup(key))
  const gap = language.value === 'ja' ? '' : ' '
  return text
    .replace(
      /[一-龥]+/g,
      (word, i) =>
        (/[a-z0-9]/i.test(text.charAt(i - 1)) ? gap : '') +
        lookup(word) +
        (/[a-z0-9]/i.test(text.charAt(i + word.length)) ? gap : ''),
    )
    .replaceAll('，', ', ')
    .replaceAll('。', '. ')
    .replaceAll('、', ', ')
}
