export const { evaluate, analyze, sensitivity, ratioCost } = (() => {
  // Stateless computations. A configuration key always denotes one observation context.
  const sum = (a) => a.reduce((s, x) => s + x, 0)
  const mean = (a) => (a.length ? sum(a) / a.length : null)
  const unique = (a) => [...new Set(a)]
  const pos = (v) => Number.isFinite(v) && v > 0
  function group(rows, key) {
    const m = new Map()
    for (const row of rows) {
      const k = key(row)
      if (!m.has(k)) m.set(k, [])
      m.get(k).push(row)
    }
    return m
  }
  function rank(values) {
    return values.map((v) => 0.5 + sum(values.map((x) => (x < v ? 1 : x === v ? 0.5 : 0))))
  }
  function correlation(x, y) {
    if (x.length < 2) return { spearman: null, kendall: null }
    const center = (a) => a.map((v) => v - (a.length + 1) / 2)
    const rx = center(rank(x)),
      ry = center(rank(y))
    const dot = (a, b) => sum(a.map((v, i) => v * b[i]))
    const d = Math.sqrt(dot(rx, rx) * dot(ry, ry))
    let pairs = 0,
      nx = 0,
      ny = 0
    for (let i = 0; i < x.length; i++)
      for (let j = 0; j < i; j++) {
        const a = Math.sign(x[i] - x[j]),
          b = Math.sign(y[i] - y[j])
        pairs += a * b
        nx += a * a
        ny += b * b
      }
    return { spearman: d ? dot(rx, ry) / d : null, kendall: nx * ny ? pairs / Math.sqrt(nx * ny) : null }
  }

  const engRef = 'GPT-6.2 Sol · medium'
  const key = (r) => JSON.stringify([r.org, r.bench])
  const valid = (r) => Number.isFinite(r.score) && r.score >= 0 && r.score <= 100
  const active = (m, k) => (Object.hasOwn(m, k) && pos(m[k]) ? m[k] : 0)
  const unit = (arr) => {
    const max = Math.max(0, ...arr)
    if (!max) return arr.map(() => 0)
    const scaled = arr.map((x) => x / max)
    const total = sum(scaled)
    return scaled.map((x) => x / total)
  }
  const percentile = (v, a) => 100 * mean(a.map((x) => (x < v ? 1 : x === v ? 0.5 : 0)))
  function calibrate(rows) {
    const sets = [...group(rows, key)].map(([k, rs]) => {
      const values = new Map(rs.map((r) => [r.id, r.score]))
      const a = [...values.values()]
      const { org, bench } = rs[0]
      const ceiling = mean(a.map((x) => +(x >= 98))),
        floor = mean(a.map((x) => +(x <= 2)))
      const spread = Math.max(...a) - Math.min(...a)
      const gaps = [...group(rs, (r) => r.model).values()]
        .filter((g) => g.length >= 2)
        .map((g) => Math.max(...g.map((r) => r.score)) - Math.min(...g.map((r) => r.score)))
      const noise = mean(rs.map((r) => r.se).filter(pos))
      const weak = gaps.length && mean(gaps) < (noise === null ? 2 : 2 * noise)
      const quality = (!spread ? 0 : Math.max(0.1, 1 - Math.max(ceiling, floor))) * (weak ? 0.5 : 1)
      const meta = {
        org,
        bench,
        n: a.length,
        anchors: 0,
        mae: null,
        mode: '仅单榜',
        ceiling,
        floor,
        spread,
        effortRange: mean(gaps),
        noise,
        quality,
      }
      return { k, values, meta }
    })
    const maps = new Map()
    if (sets.length === 1 && sets[0].meta.quality) {
      maps.set(sets[0].k, sets[0].values)
      sets[0].meta.mode = '原分'
    }
    // Consider every distinct intersection, so one broad pair cannot preempt other labs.
    const cohorts = new Map()
    for (const set of sets.filter((s) => s.meta.quality)) {
      const ids = [...set.values.keys()].sort()
      for (const shared of [
        ids,
        ...[...cohorts.values()].map((a) => a.filter((id) => set.values.has(id))),
      ]) {
        if (shared.length >= 5) cohorts.set(JSON.stringify(shared), shared)
      }
    }
    let chosen = null,
      merit = -1
    for (const ids of cohorts.values()) {
      const candidates = sets.filter((s) => s.meta.quality && ids.every((id) => s.values.has(id)))
      if (unique(candidates.map((s) => s.meta.org)).length < 2) continue
      const ranked = candidates
        .map((s) => {
          const sample = ids.map((id) => s.values.get(id))
          const loo = sample.map((v, i) =>
            percentile(
              v,
              sample.filter((_, j) => i !== j),
            ),
          )
          return { s, sample, loo }
        })
        .filter((r) => unique(r.sample).length >= 4)
      for (const [i, left] of ranked.entries())
        for (const right of ranked.slice(i + 1)) {
          if (
            left.s.meta.org === right.s.meta.org ||
            !(correlation(left.sample, right.sample).spearman >= 0.4)
          )
            continue
          const metrics = ranked.map((r) => {
            const peers = [left, right].filter((t) => t !== r)
            const mae = mean(r.loo.map((v, i) => Math.abs(v - mean(peers.map((t) => t.loo[i])))))
            return { ...r, mae }
          })
          const admitted = metrics.filter((r) => r.mae <= 25)
          if (![left, right].every((t) => admitted.some((r) => r.s === t.s))) continue
          const labs = unique(admitted.map((r) => r.s.meta.org)).length
          // Prefer cohorts passing the formal sample floor, then more labs, then more anchors.
          const score = (ids.length >= 8 ? 1e9 : 0) + labs * 1e5 + ids.length
          if (score > merit) {
            merit = score
            chosen = { ids, metrics, pair: [left.s.meta.bench, right.s.meta.bench] }
          }
        }
    }
    if (chosen) {
      const { ids, metrics, pair } = chosen
      for (const s of sets) {
        const { values, meta } = s
        meta.anchors = ids.filter((id) => values.has(id)).length
        const r = metrics.find((r) => r.s === s)
        if (!r) continue
        meta.mae = r.mae
        if (r.mae > 25) continue
        meta.mode = '共同样本百分位'
        meta.reference = ids
        meta.pair = pair
        maps.set(s.k, new Map([...values].map(([id, v]) => [id, percentile(v, r.sample)])))
      }
    }
    return {
      maps,
      calibration: sets.map((s) => s.meta),
      quality: new Map(sets.map((s) => [s.k, s.meta.quality])),
    }
  }
  function totals(items, field) {
    return Object.fromEntries(
      [...group(items, (i) => i.r[field])].map(([k, g]) => [k, sum(g.map((i) => i.p))]),
    )
  }
  function pool(rows, domains, orgs, benches, quality) {
    const byDomain = group(rows, (r) => r.domain)
    const wanted = Object.keys(domains).filter((d) => active(domains, d))
    const present = wanted.filter((d) => byDomain.has(d))
    const coverage = sum(unit(wanted.map((d) => domains[d])).filter((_, i) => byDomain.has(wanted[i])))
    const dw = unit(present.map((d) => domains[d]))
    const items = []
    present.forEach((d, i) => {
      const groups = [...group(byDomain.get(d), (r) => r.org)]
      const ow = unit(groups.map(([org]) => orgs[org]))
      groups.forEach(([, g], j) => {
        const input = unit(g.map((r) => benches[r.bench]))
        const bw = unit(g.map((r, i) => input[i] * quality(r)))
        g.forEach((r, k) => items.push({ r, p: dw[i] * ow[j] * bw[k] }))
      })
    })
    const org = totals(items, 'org'),
      bench = totals(items, 'bench')
    const hhi = items.length ? sum(Object.values(org).map((p) => p * p)) : null
    return { items, org, bench, hhi, coverage, missing: wanted.filter((d) => !byDomain.has(d)), wanted }
  }
  function evidence(r) {
    return (
      Math.min(1, Math.sqrt((r.n || 1) / 100)) *
      (r.repeats >= 2 ? 1 : 0.8) *
      (pos(r.se) ? 1 / (1 + r.se / 10) : 0.8) *
      (r.contaminated ? 0.25 : 1) *
      (r.stale ? 0.5 : 1)
    )
  }
  function ratioCost(r) {
    if (r.excluded || r.excludesFailures || !pos(r.success) || r.success > r.n * r.repeats) return null
    const total =
      r.totalUsd ?? (pos(r.usd) && pos(r.n) && pos(r.repeats) ? r.usd * r.n * r.repeats : null)
    return pos(total) ? total / r.success : null
  }
  function canonical(r) {
    if (!r.originOrg && !r.originBench) return r
    return { ...r, org: r.originOrg || r.org, bench: r.originBench || r.bench }
  }
  function evaluate(records, w, usd = false) {
    if (usd && new Set(records.map(key)).size > 1) throw Error('USD requires a single protocol')
    const uniqueRows = [
      ...new Map(records.map(canonical).map((r) => [JSON.stringify([r.id, key(r)]), r])).values(),
    ]
    const allowed = uniqueRows.filter(
      (r) => !r.excluded && (!w.strict || (r.verified === true && !r.estimated)),
    )
    const ability = allowed.filter(
      (r) => active(w.ability, r.domain) && active(w.ao, r.org) && active(w.ab, r.bench) && valid(r),
    )
    const cost = allowed.filter(
      (r) =>
        active(w.cost, r.domain) &&
        active(w.co, r.org) &&
        active(w.cb, r.bench) &&
        pos(r.usd) &&
        (w.estimates || !r.estimated),
    )
    const refs = new Map(cost.filter((r) => r.id === engRef).map((r) => [key(r), r]))
    const { maps, quality, calibration } = calibrate(ability)
    const aq = (r) => quality.get(key(r)) * evidence(r)
    const aRows = group(
      ability.filter((r) => maps.has(key(r))),
      (r) => r.id,
    )
    const cRows = group(
      cost.filter((r) => usd || refs.has(key(r))),
      (r) => r.id,
    )
    const evidenceById = new Map()
    const points = [...group(uniqueRows, (r) => r.id)].map(([id, all]) => {
      const { model, vendor, region, effort } = all[0]
      const a = pool(aRows.get(id) || [], w.ability, w.ao, w.ab, aq)
      const c = pool(cRows.get(id) || [], w.cost, w.co, w.cb, evidence)
      const domains = {}
      const value = (i) => maps.get(key(i.r)).get(id)
      for (const [d, g] of group(a.items, (i) => i.r.domain)) {
        domains[d] = sum(g.map((i) => value(i) * i.p)) / sum(g.map((i) => i.p))
      }
      const score = a.items.length ? sum(a.items.map((i) => value(i) * i.p)) : null
      const ratios = c.items.map(({ r }) => usd ? r.usd : r.usd / refs.get(key(r)).usd)
      const multiple =
        ratios.length && pos(ratios[0]) && ratios.every((v) => v === ratios[0])
          ? ratios[0]
          : c.items.length
            ? Math.exp(sum(c.items.map((i) => i.p * (Math.log(i.r.usd) - Math.log(refs.get(key(i.r)).usd)))))
            : null
      // Both sides of each ratio must pass the evidence gates. Count each task weight only once.
      const costEvidence = c.items.flatMap(({ r }) => usd ? [r] : [r, refs.get(key(r))])
      evidenceById.set(id, { ability: a.items.map(i => i.r), costs: [...new Set(costEvidence)] })
      const evidenceRows = [...a.items.map(({ r }) => r), ...costEvidence]
      const reasons = []
      if (
        a.items.some(
          (i) => calibration.find((s) => s.org === i.r.org && s.bench === i.r.bench).anchors < 8,
        )
      )
        reasons.push('校准共同样本不足 8')
      if (
        costEvidence.some(
          (r) => r.estimated && (!(r.holdoutN >= 10) || !(r.mape >= 0 && r.mape <= 0.2) || !Number.isFinite(r.mape)),
        )
      )
        reasons.push('费用估算缺合格留出验证')
      if (!a.wanted.length) reasons.push('能力权重为零')
      if (!c.wanted.length) reasons.push('成本权重为零')
      if (a.missing.length) reasons.push('能力缺测或未校准 ' + a.missing.join(', '))
      if (c.missing.length) reasons.push((usd ? '费用缺测或未启用 ' : '费用缺测或缺同榜参照 ') + c.missing.join(', '))
      if (Math.max(...Object.values(a.org)) > 0.25 + 1e-12) reasons.push('评测机构超过 25%')
      const family = totals(
        a.items.map((i) => ({ ...i, r: { family: i.r.family || i.r.bench } })),
        'family',
      )
      if (Math.max(...Object.values(family)) > 0.1 + 1e-12) reasons.push('题库超过 10%')
      if (Object.keys(c.org).length < 2) reasons.push('成本来源不足两家')
      if (evidenceRows.some((r) => r.verified !== true) || costEvidence.some((r) => r.excludesFailures))
        reasons.push('证据未通过高可信核验')
      if (effort === 'ultra' && c.items.some((i) => !i.r.fullCost))
        reasons.push('子代理等费用未完整核验')
      const estimated = costEvidence.some((r) => r.estimated)
      if (usd) reasons.push(estimated ? '单榜美元为单源估算，仅供探索' : '单榜美元仅作单源对照')
      const enough = evidenceRows.every((r) => r.n >= 30)
      if (!enough) reasons.push('样本不足 30')
      const grade =
        score === null || !pos(multiple)
          ? 'N/A'
          : reasons.length
            ? 'D'
            : estimated
              ? 'C'
              : evidenceRows.every((r) => r.n >= 100 && r.repeats >= 2) &&
                  Object.keys(c.org).length >= 3
                ? 'A'
                : 'B'
      const formal = grade === 'A' || grade === 'B'
      if (grade === 'C') reasons.push('仅经验证估算')
      const successCost = Object.fromEntries(all.map((r) => [r.bench, ratioCost(r)]))
      return {
        id,
        model,
        vendor,
        region,
        effort,
        score,
        cost: pos(multiple) ? multiple : null,
        grade,
        formal,
        estimated,
        reasons,
        domains,
        successCost,
        family,
        aw: a.bench,
        cw: c.bench,
        aOrg: a.org,
        cOrg: c.org,
        aHHI: a.hhi,
        cHHI: c.hhi,
        aEffective: a.hhi ? 1 / a.hhi : null,
        cEffective: c.hhi ? 1 / c.hhi : null,
        missingA: a.missing,
        missingC: c.missing,
        aCoverage: a.coverage,
        cCoverage: c.coverage,
      }
    })
    return { points, calibration, evidenceById }
  }

  function usable(p) {
    return Number.isFinite(p.score) && pos(p.cost)
  }
  function analyze(points, budget = Infinity) {
    const rows = points.filter(usable).sort((a, b) => a.cost - b.cost || b.score - a.score)
    const front = []
    let top = -Infinity,
      last = null
    for (const p of rows) {
      if (p.score > top || (p.score === top && last === p.cost)) {
        front.push(p)
        top = p.score
        last = p.cost
      }
    }
    const feasible = front.filter((p) => p.cost <= budget)
    const best = feasible.filter((p) => p.score === feasible.at(-1).score)
    let knees = []
    if (front.length >= 3 && front[0].score < front.at(-1).score) {
      const a = front[0],
        b = front.at(-1)
      const d = front.map(
        (p) =>
          (p.score - a.score) / (b.score - a.score) -
          (Math.log(p.cost) - Math.log(a.cost)) / (Math.log(b.cost) - Math.log(a.cost)),
      )
      const peak = Math.max(...d)
      if (peak > 1e-10) knees = front.filter((_, i) => peak - d[i] < 1e-10)
    }
    return { front, knees, best }
  }
  const ids = (rows) => rows.map((p) => p.id)
  function compare(base, rows, budget) {
    const other = new Map(rows.map((p) => [p.id, p]))
    const common = base.filter((p) => other.has(p.id))
    const paired = common.map((p) => other.get(p.id))
    const corr = (field) =>
      correlation(
        common.map((p) => p[field]),
        paired.map((p) => p[field]),
      )
    const cost = corr('cost')
    const a = ids(analyze(common, budget).front),
      b = ids(analyze(paired, budget).front)
    return {
      common: common.length,
      ...corr('score'),
      costSpearman: cost.spearman,
      costKendall: cost.kendall,
      jaccard: common.length
        ? a.filter((id) => b.includes(id)).length / unique(a.concat(b)).length
        : null,
    }
  }
  function sensitivity(records, w, budget = Infinity, reference = null) {
    records = records.map(canonical).filter((r) => r.effort !== 'ultra' || r.fullCost === true)
    const candidate = (p) =>
      usable(p) && (!w.multi || (Object.keys(p.aOrg).length >= 2 && Object.keys(p.cOrg).length >= 2))
    const original = evaluate(records, w).points,
      base = original.filter(candidate)
    const total = original.length
    const orgs = unique([...records.map((r) => r.org), 'AA'])
    function summary(name, rows) {
      const points = rows
        .filter((p) => (p.mixedAxis ? usable(p) : candidate(p)))
        .sort((a, b) => b.score - a.score || a.cost - b.cost)
      const { front, knees, best } = analyze(points, budget)
      return {
        name,
        n: points.length,
        total,
        coverage: total ? points.length / total : null,
        formal: points.filter((p) => p.formal).length,
        ranking: ids(points),
        front: ids(front),
        knees: ids(knees),
        best: ids(best),
        ...compare(base, points, budget),
      }
    }
    function concentration(field) {
      const list = base.filter((p) => Object.keys(p[field]).length)
      return orgs.map((org) => {
        const vals = list.map((p) => p[field][org] || 0)
        return {
          org,
          min: vals.length ? Math.min(...vals) : null,
          avg: mean(vals),
          max: vals.length ? Math.max(...vals) : null,
        }
      })
    }
    const removed = unique([...orgs, 'AA']).map((org) =>
      summary(
        org,
        evaluate(
          records.filter((r) => r.org !== org),
          w,
        ).points,
      ),
    )
    const combinations = []
    if (reference) {
      // Cross the two independent axes only on exact configuration labels.
      const poolSize = unique([...original, ...reference].map((p) => p.id)).length
      const matched = new Map(reference.filter(usable).map((p) => [p.id, p]))
      const common = base.filter((p) => matched.has(p.id))
      for (const a of [true, false])
        for (const c of [true, false]) {
          const mixed = common.map((p) => ({
            id: p.id,
            mixedAxis: true,
            score: a ? matched.get(p.id).score : p.score,
            cost: c ? matched.get(p.id).cost : p.cost,
            formal: !a && !c && p.formal,
          }))
          const count = a === c ? (a ? matched.size : base.length) : reference.filter((r) =>
            (a ? Number.isFinite(r.score) : pos(r.cost)) && base.some((p) => p.id === r.id),
          ).length
          combinations.push({
            ...summary((a ? 'AA' : '综合') + ' × ' + (c ? 'AA' : '综合'), mixed),
            available: count,
            total: poolSize,
            coverage: poolSize ? count / poolSize : null,
          })
        }
    } else
      for (const a of [true, false])
        for (const c of [true, false]) {
          const opts = { ...w, ao: a ? { AA: 100 } : w.ao, co: c ? { AA: 100 } : w.co }
          combinations.push(
            summary((a ? 'AA' : '综合') + ' × ' + (c ? 'AA' : '综合'), evaluate(records, opts).points),
          )
        }
    const perturbations = []
    for (const field of ['ability', 'cost', 'ab', 'cb'])
      for (const [k, v] of Object.entries(w[field]))
        if (pos(v) && (!['ab','cb'].includes(field) || records.some(r=>r.bench===k))) {
          for (const factor of [0.8, 1.2]) {
            const opts = { ...w, [field]: { ...w[field], [k]: v * factor } }
            perturbations.push(
              summary(field + ' · ' + k + ' × ' + factor, evaluate(records, opts).points),
            )
          }
        }
    const ends = analyze(base, budget).front
    const endpoints = ends.length
      ? [ends[0], ends.at(-1)].map((p) =>
          summary(
            '去端点 ' + p.id,
            base.filter((x) => x.cost !== p.cost),
          ),
        )
      : []
    return {
      baseline: summary('基准', base),
      removed,
      combinations,
      perturbations,
      endpoints,
      concentration: {
        ability: concentration('aOrg'),
        cost: concentration('cOrg'),
        aEffective: mean(base.map((p) => p.aEffective).filter(pos)),
        cEffective: mean(base.map((p) => p.cEffective).filter(pos)),
        aHHI: mean(base.map((p) => p.aHHI).filter(pos)),
        cHHI: mean(base.map((p) => p.cHHI).filter(pos)),
      },
    }
  }
  return { evaluate, analyze, sensitivity, ratioCost }
})()
