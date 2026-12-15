const groups = {
  ability: '能力领域',
  cost: '成本任务组合',
  ao: '能力 · 机构',
  co: '成本 · 机构',
  ab: '能力 · Benchmark',
  cb: '成本 · Benchmark',
}
const defaults = () => initial(rows)
function openWeights() {
  weightPanel()
  $('#panel').showModal()
}
function preset(name) {
  state.preset = name
  if (name !== '自定义') {
    const tasks = {
      综合均衡: ['综合', '综合'],
      编程开发: ['VB v4', 'LiveBench Coding'],
      Agent: ['ALE 1.1', 'Terminal-Bench 4.1'],
      数理研究: ['LiveBench Reasoning', 'LiveBench Reasoning'],
      商业办公: ['Finance Agent v2.1', 'EMB v1.1'],
    }
    state.cards.forEach((c, i) => {
      c.bench = tasks[name][i]
      c.usd =
        c.bench !== '综合' &&
        !rows.some((r) => r.bench === c.bench && r.id === 'GPT-6.2 Sol · medium' && r.usd > 0)
    })
    state.w.ability = vector(presets[name])
    if (state.linked) state.w.cost = { ...state.w.ability }
  }
  render()
  weightPanel()
}
function edited(g, redraw = true) {
  if (state.linked && g === 'ability') state.w.cost = { ...state.w.ability }
  if (g === 'cost') state.linked = false
  state.preset = '自定义'
  render()
  if (redraw) weightPanel()
  else updateNumbers()
}
function updateNumbers() {
  for (const g of dimensions) {
    const values = Object.values(state.w[g]),
      sum = values.reduce((a, b) => a + b, 0)
    values.forEach((v, j) => {
      const row = $('#w' + g + j)
      if (!row) return
      const [chk, rng, num] = row.querySelectorAll('input')
      chk.checked = v > 0
      rng.value = Math.min(v, 100)
      if (document.activeElement !== num) num.value = v
      row.querySelector('span').textContent = sum ? pct(v / sum) : '暂停'
    })
  }
}
function entry(g, j, val, check) {
  const k = Object.keys(state.w[g])[j]
  if (check) toggle(state, g, k, val)
  else {
    const n = Math.min(1e9, Math.max(0, +val || 0))
    if (n === 0) toggle(state, g, k, false)
    else state.w[g][k] = n
  }
  edited(g, check)
  $('#linkCost').checked = state.linked
}
function bulk(g, type) {
  if (type === 2) state.w[g] = defaults().w[g]
  else for (const k in state.w[g]) toggle(state, g, k, type === 1)
  edited(g)
}
function orgs(type) {
  for (const g of ['ao', 'co'])
    for (const k in state.w[g]) toggle(state, g, k, type === 2 || (k === 'AA') === !!type)
  if (type === 1) {
    for (const c of state.cards) Object.assign(c, { bench: aaTitle, usd: true })
    showAA()
  }
  if (type === 0)
    state.cards.forEach((c, i) => {
      if (c.bench === aaTitle) Object.assign(c, defaults().cards[i])
    })
  edited('ao')
}
function disableOrg(j) {
  const k = Object.keys(state.w.ao)[j]
  for (const g of ['ao', 'co']) toggle(state, g, k, false)
  edited('ao')
}
function weightPanel() {
  const active = $$('#weights details[open]').map((e) => e.id)
  $('#tools').innerHTML =
    '<div class="row">' +
    btn('排除 AA', 'orgs(0)') +
    btn('仅 AA', 'orgs(1)') +
    btn('全机构', 'orgs(2)') +
    btn('导出设置', "save('weights.json',JSON.stringify(state,null,2))") +
    btn('导入设置', 'loadFile(false)') +
    btn('导入授权 AA', 'loadFile(true)') +
    btn('全部重置', 'state=defaults();selected.clear();render();weightPanel()') +
    '</div><p>同时关闭两个轴的机构记录</p><div class="row">' +
    Object.keys(state.w.ao)
      .map((k, j) => btn('− ' + k, 'disableOrg(' + j + ')'))
      .join('') +
    '</div><p>公开版已引用 AA 指数对照。额外导入需自行授权。开关同时作用于能力和成本，单榜图只使用所选任务。切到综合查看跨榜权重。</p><div class="row"><label><input type="checkbox" id="linkCost" ' +
    (state.linked ? 'checked' : '') +
    ' onchange="state.linked=this.checked;edited(\'ability\')">成本随能力联动</label><label><input type="checkbox" ' +
    (state.w.strict ? 'checked' : '') +
    ' onchange="state.w.strict=this.checked;render()">仅高可信实测</label></div><p>输入相对百分比，右列按所在面板归一。实际计算在每个可用领域、机构内重新分配，详见有效权重。单独修改成本会解除联动。</p>'
  $('#weights').innerHTML = dimensions
    .map((g) =>
      block(
        'group' + g,
        groups[g],
        '<div class="row">' +
          ['清空', '全选', '恢复默认'].map((t, j) => btn(t, "bulk('" + g + "'," + j + ')')).join('') +
          '</div>' +
          Object.keys(state.w[g])
            .map((k, j) => {
              const name = fields[k] || k,
                act = "entry('" + g + "'," + j + ',this.'
              return (
                '<div class="weight" id="w' +
                g +
                j +
                '"><label><input type="checkbox" onchange="' +
                act +
                'checked,true)">' +
                esc(name) +
                '</label><input aria-label="' +
                esc(name) +
                ' 滑块" type="range" min="0" max="100" oninput="' +
                act +
                'value,false)"><input aria-label="' +
                esc(name) +
                ' 百分比" type="number" min="0" max="1000000000" oninput="' +
                act +
                'value,false)"><span></span></div>'
              )
            })
            .join(''),
      ),
    )
    .join('')
  for (const id of active.length ? active : ['groupability', 'groupcost']) $('#' + id).open = true
  updateNumbers()
}
function loadFile(aa) {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json'
  input.onchange = async () => {
    try {
      const raw = await input.files[0].text()
      if (aa) {
        const list = JSON.parse(raw)
        if (!Array.isArray(list) || !list.length || list.length > 3000) throw Error('需要记录数组')
        for (const r of list) {
          if (
            !['model', 'effort', 'vendor', 'region', 'bench', 'url', 'id'].every(
              (k) => typeof r[k] === 'string',
            ) ||
            !Number.isSafeInteger(r.repeats) ||
            r.repeats < 1 ||
            (r.success != null &&
              (!Number.isSafeInteger(r.success) || r.success < 0 || r.success > r.n * r.repeats))
          )
            throw Error('模型、轮次或成功数格式错误')
          if (
            r.org !== 'AA' ||
            !Object.hasOwn(fields, r.domain) ||
            !/^AA [\w .-]{1,75}$/.test(r.bench) ||
            !/^https:\/\/(www\.)?artificialanalysis\.ai\//.test(r.url) ||
            r.id !== r.model + ' · ' + r.effort ||
            typeof r.vendor !== 'string' ||
            !Number.isFinite(r.score) ||
            r.score < 0 ||
            r.score > 100 ||
            !(Number.isFinite(r.usd) && r.usd > 0) ||
            !Number.isInteger(r.n) ||
            r.n < 1 ||
            r.originOrg ||
            r.originBench
          )
            throw Error('AA 记录无效')
          if (
            (r.vendor === 'OpenAI' || /^gpt/i.test(r.model)) &&
            !datasets[0].some((p) => p.id === r.id && r.effort !== 'ultra')
          )
            throw Error('GPT 配置超出范围')
          r.verified = false
          r.estimated = true
        }
        rows = datasets[0].concat(datasets[1], list)
        state = defaults()
      } else state = restore(raw, rows)
      warning = ''
      render()
      weightPanel()
    } catch (e) {
      alert(translate('导入失败 · ' + e.message))
    }
  }
  input.click()
}
$('#theme').onchange = (e) => set('theme', e.target.value)
$('#share').onclick = () => {
  const t = $('#link textarea')
  t.value = webRoot + (pageId ? 'global.html' : '') + languageQuery() + '#s=' + encodeURIComponent(JSON.stringify(state))
  $('#link').showModal()
  t.select()
}
window.onresize = () => views.forEach((_, i) => plot(i))
document.onfullscreenchange = window.onresize
render()
if (location.hash === '#sources') toggleReview()
window.addEventListener('hashchange', () => {
  if (standalone && ['#global', '#gpt', ''].includes(location.hash)) {
    pageId = pageIndex()
    selected.clear()
    render()
    window.scrollTo(0, 0)
  }
  if (location.hash === '#sources' && $('#review').hidden) toggleReview()
  if (location.hash === '#aa') showAA()
})
