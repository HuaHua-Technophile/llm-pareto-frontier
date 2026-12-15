export default import.meta.glob<Record<string, string>>('../locales/*.json', {
  eager: true,
  import: 'default',
})
