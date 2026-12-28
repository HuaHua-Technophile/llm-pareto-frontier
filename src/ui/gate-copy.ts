const english: Record<string, [string, string]> = {
  ability: ['Ability · 100%', 'Provide calibrated scores for every active domain, version and effort.'],
  cost: ['Cost · 100%', 'Supply matched fees for the candidate and Sol medium in each active domain.'],
  org: ['Evaluator ≤ 25%', 'Use at least four independent evaluators and check effective shares.'],
  family: ['Task bank ≤ 10%', 'Use at least ten independent banks. Derivatives share one cap.'],
  sources: ['Cost sources ≥ 2', 'Add comparable receipts from an independent evaluator.'],
  anchors: ['Shared anchors ≥ 8', 'Evaluate common configurations and check held-out error.'],
  sample: ['Tasks per suite ≥ 30', 'Count independent tasks. Exclude repetitions and subchecks.'],
  verified: [
    'Verified evidence',
    'Verify who ran the tests, independence and charges for all attempts.',
  ],
  observed: ['Observed spend', 'Provide actual bills for both sides of the ratio.'],
  validation: [
    'Holdout validation',
    'At least ten holdouts and MAPE ≤ 20%. Estimates qualify for C at best.',
  ],
  scope: [
    'Composite only',
    'Single benchmarks are exploratory. Return to composite to assess eligibility.',
  ],
}
export const gateLabel = (key: string) => english[key]?.[0] ?? key
export const gateNeed = (key: string) => english[key]?.[1] ?? key
