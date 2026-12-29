import { expect, it } from 'vitest'
import { contrastAccent } from './huahua-ui/accent'

it('preserves readable colors and adjusts a low-contrast custom color for the current theme', () => {
  expect(contrastAccent('#007665', false)).toBe('#007665')
  expect(contrastAccent('#5de0be', true)).toBe('#5de0be')
  const pale = contrastAccent('#ffffff', false)
  const dim = contrastAccent('#000000', true)
  expect(parseInt(pale.slice(1, 3), 16)).toBeLessThanOrEqual(118)
  expect(parseInt(dim.slice(1, 3), 16)).toBeGreaterThanOrEqual(128)
})
