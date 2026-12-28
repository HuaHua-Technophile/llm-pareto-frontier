const luminance = (channels: number[]) =>
  channels.reduce((sum, channel, index) => {
    const s = channel / 255
    return (
      sum + [0.2126, 0.7152, 0.0722][index] * (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4)
    )
  }, 0)

export function contrastAccent(color: string, dark: boolean) {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return color
  const channels = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))
  // Allow for the small color shift of the translucent panel over its background.
  const surface = luminance(dark ? [35, 46, 57] : [239, 241, 243])
  for (let step = 0; step <= 100; step++) {
    const adjusted = channels.map((channel) =>
      Math.round(channel + (((dark ? 255 : 0) - channel) * step) / 100),
    )
    const value = luminance(adjusted)
    if ((Math.max(value, surface) + 0.05) / (Math.min(value, surface) + 0.05) >= 4.5)
      return '#' + adjusted.map((channel) => channel.toString(16).padStart(2, '0')).join('')
  }
  return dark ? '#ffffff' : '#000000'
}
