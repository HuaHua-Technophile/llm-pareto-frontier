import { it, expect } from 'vitest'
import { licensed } from './io.js'

const record = {
  model: 'Sample',
  effort: 'high',
  id: 'Sample · high',
  vendor: 'Example',
  region: 'US',
  bench: 'AA Sample',
  domain: 'code',
  url: 'https://artificialanalysis.ai/',
  org: 'AA',
  score: 60,
  n: 10,
  repeats: 2,
  usd: 1,
}

it('rejects conflicting observations before scoring and cost lookup disagree', () => {
  const second = { ...record, usd: 2, score: 70 }
  for (const pair of [
    [record, second],
    [second, record],
  ]) {
    expect(() => licensed(JSON.stringify(pair))).toThrow()
  }
  const other = { ...record, bench: 'AA Other' }
  expect(
    licensed(JSON.stringify([record, other]))
      .slice(-2)
      .map((r) => r.bench),
  ).toEqual(['AA Sample', 'AA Other'])
})

it('requires a real domain name and exact trial counts', () => {
  for (const change of [{ domain: ['code'] }, { n: Number.MAX_SAFE_INTEGER }, { totalUsd: -1 }]) {
    expect(() => licensed(JSON.stringify([{ ...record, ...change }]))).toThrow()
  }
})
