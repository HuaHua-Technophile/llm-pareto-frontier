import { createApp } from 'vue'
import { ElScrollbar } from 'element-plus/es/components/scrollbar/index'
import ArtMenu from './ArtMenu.vue'
export { drawArtwork, createArtSurface } from './artwork'

export function mountPalette(host: HTMLElement) {
  return createApp(ArtMenu).mount(host)
}

// Static hosts keep their existing nodes and event handlers during enhancement.
export function mountScrollbar(host: HTMLElement) {
  const nodes = [...host.childNodes]
  const app = createApp(ElScrollbar, { tabindex: 0 })
  const bar = app.mount(host) as InstanceType<typeof ElScrollbar>
  const view = host.querySelector('.el-scrollbar__view')!
  view.append(...nodes)
  bar.update()
  return () => {
    const current = [...view.childNodes]
    app.unmount()
    host.replaceChildren(...current)
  }
}
