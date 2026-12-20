import { createApp } from 'vue'
import ArtMenu from './ArtMenu.vue'
export { drawArtwork, createArtSurface } from './artwork'

export function mountPalette(host: HTMLElement) {
  return createApp(ArtMenu).mount(host)
}
