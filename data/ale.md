# Agents' Last Exam v1.1

Results by [UC Berkeley RDI](https://agents-last-exam.org/leaderboard), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Data reviewed on 2026-12-15 from the [public JSON](https://agents-last-exam.org/api/demo/leaderboard/v1.1). These summaries select models, distinguish harnesses, normalize scores, and convert summed time and estimated cost to per-task means. No endorsement is implied.

The selected 19 configurations have 122 runs on 122 tasks each (86 Linux, 36 Windows), benchmark commit 2e91edd, results last updated 2026-11-18. Use all-platform records once. Platform subsets and the board's best-setting display are never counted separately. External runs marked by the publisher and Fable 5.2's smaller 113-task sample were excluded. The GPT cohort contains five ordinary levels each for Sol and Terra. The model-effort names match across tasks for exploratory aggregation only. Codex client builds and billing endpoints were not established as identical.

The ability axis uses 100 × mean partial credit. Success counts require perfect completion. Failed and timed-out runs retain their publisher grades. GPT-6.2 Sol medium scored 70.26 with 47 perfect completions. Its $74.30 solver estimate for 122 tasks corresponds to $0.6090 per task. Runtime is summed agent execution time divided by 122 and converted to minutes, excluding setup and grading.

List prices as of 2026-11-17 include separate cache reads and writes where applicable. Tencent Hy4 uses OpenRouter prices. Long-context adjustments depend on request-level records. Missing usage, tool services and unreported retry charges can understate cost. No user invoices or verified child-agent totals are available.

Use Python 3.10+ and run `python collect/ale.py` from the project root. Supply `--input PATH` to use an authorized original JSON snapshot. A different release requires review before replacing the committed records.
