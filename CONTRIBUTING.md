# Contributing

Please open a focused pull request with the original source URL, the collection date, the change you observed and its effect on the chart. Never submit credentials, user-specific paths, private prompts, unlicensed tables or execution logs.

## Reproduce before editing

Follow the [build and test instructions](README.md#reproduce-v120) on the release checkout. Keep review files in your system temporary directory. Use a separate checkout when refreshing the two core files because their collector writes directly to `data/`.

## Review a new snapshot

1. Check [data permissions](DATA.md) and publisher changes first. Record the task author, executor, publisher, suite version, tooling, model ID and exact effort. Flag uncertainty explicitly. Keep billing endpoints and incomparable harnesses separate.
2. For Radar and VulcanBench follow [core acquisition](data/core.md#acquisition-and-reuse). Compare input hashes, task counts and judge protocols with the last cut. Update the round guard only after confirming the new protocol. For LiveBench and Terminal-Bench follow [global acquisition](data/global.md#coverage-and-reproduction) and diff the temporary candidate against `data/global.json`.
3. Consult [Bug Hunt](data/bughunt.md), [ALE](data/ale.md), [AI BENCHY](data/reason.md) and [Vals](data/vals.md) for the new sources. Keep the 50 individual decisions in data/review-*.json current. Check units and denominators against the primary record. Preserve unknowns with `null`. Keep the original evaluator and bank for duplicates and derivatives. No interpolated effort settings. Support an estimate with a holdout sample and measured errors before seeking grade C.
4. Update the relevant source notes and snapshot dates, then run `pnpm test`, `pnpm build` and `pnpm report`. Review changed ranks, frontier membership, knees, budgets, coverage, calibration error and source concentration. Explain every newly formal point.
5. Open the offline artifact with networking disabled. Check narrow and wide layouts, keyboard navigation, themes, shared settings and exports. Refresh the preview from an actual chart if the UI changes.

The independent checks in [test/independent.test.js](test/independent.test.js) should remain separate from production formulas. Add a failing case before fixing a calculation bug. The [MIT license](LICENSE) covers original code. Third-party material retains its own terms.
