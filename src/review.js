function reviewHTML() {
  const list = datasets[3]
  return (
    '<h2>来源审阅 · ' +
    list.length +
    ' 项</h2><p>逐项核查能力与任务费用。原页表示查看了发布页面，不代表所有执行记录均已公开。部分或受阻的项目保留待核说明。</p>' +
    '<label>查找来源 <input id="review-query" type="search" placeholder="例如 Agent" oninput="filterReview(this.value)"></label>' +
    table(
      ['项目与原始链接', '访问情况', '能力证据', '费用证据', '采用方式与缺口', '采集日'],
      list.map((r) => [
        '<a target="_blank" rel="noopener noreferrer" href="' +
          esc(r.url) +
          '">' +
          esc(r.name) +
          ' ↗</a>',
        esc(r.access),
        ...[r.ability, r.cost, r.decision].map((t) => '<div class="reason">' + esc(t) + '</div>'),
        esc(r.date),
      ]),
    )
  )
}
function filterReview(q) {
  for (const tr of $$('#review tbody tr'))
    tr.hidden = !tr.textContent.toLowerCase().includes(q.toLowerCase())
}
function toggleReview() {
  const el = $('#review')
  el.hidden = !el.hidden
  if (!el.hidden) el.innerHTML = reviewHTML()
}
function capabilities(v) {
  const withScore = v.points.filter((p) => Number.isFinite(p.score)).sort((a, b) => b.score - a.score)
  if (!withScore.length || v.aa || v.c.bench === '综合' || !withScore.some((p) => !p.cost)) return ''
  return (
    '<details><summary>能力记录 ' +
    withScore.length +
    ' 项，含缺可比费用的配置</summary>' +
    table(
      ['配置', '单榜得分', '成本坐标', '来源'],
      withScore.map((p) => [
        esc(p.id),
        fmt(p.score),
        p.cost ? money(v, p) : '未计入',
        source(v.subset.find((r) => r.id === p.id)),
      ]),
    ) +
    '</details>'
  )
}
