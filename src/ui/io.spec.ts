import { it, expect } from 'vitest'
import { initial, restore } from '../state.js'
import { records } from './data'

it('settings cannot import unverified observations', () => {
  const fake = { org: 'AA', score: 100, bench: 'AA Sample', usd: 0.01 }
  expect(() => restore(JSON.stringify([fake]), records)).toThrow()
  const s = initial(records)
  Object.assign(s.w.ab, { 'AA Sample': 100 })
  expect(restore(JSON.stringify(s), records).w.ab).not.toHaveProperty('AA Sample')
})

it('migrates retired tasks without losing separate custom weights', () => {
  const s = initial(records)
  s.linked = false
  s.w.ability.code = 79
  s.w.cost.code = 14
  s.w.ao.LiveBench = 55
  s.w.cb['LiveBench Coding'] = 22
  const old = JSON.parse(JSON.stringify(s))
  old.cards[1].bench = 'Terminal-Bench 4.1'
  old.cards[1].usd = true
  old.w.ao['Terminal-Bench'] = 100
  old.w.cb['Terminal-Bench 4.1'] = 100
  old.remember['ao/Terminal-Bench'] = 90
  const next = restore(JSON.stringify(old), records)
  expect(next.w).toEqual(s.w)
  expect(next.cards).toEqual(s.cards)
  expect(next.remember).toEqual({})
})
