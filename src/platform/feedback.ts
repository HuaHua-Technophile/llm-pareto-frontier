const labels: Record<string, string> = {
  zh: '留言反馈',
  'zh-CN': '留言反馈',
  en: 'Feedback',
  es: 'Comentarios',
  pt: 'Enviar opinião',
  fr: 'Votre avis',
  ja: 'フィードバック',
  ru: 'Обратная связь',
}
export const feedbackLabel = (lang: string) => labels[lang] ?? labels.en
