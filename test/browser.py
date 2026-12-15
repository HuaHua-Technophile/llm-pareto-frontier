"""Optional: Python Playwright and a local Chrome installation, no user profile."""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
import sys

with sync_playwright() as pw, TemporaryDirectory() as tmp:
    browser = pw.chromium.launch(channel="chrome", headless=True)
    page = browser.new_page(accept_downloads=True)
    page.set_default_timeout(5000)
    errors, requests = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: requests.append(r.url))
    online = len(sys.argv) > 1
    if not online:
        page.context.set_offline(True)
    url = sys.argv[1] if online else Path("dist/llm-pareto-frontier.html").resolve().as_uri()
    page.goto(url, timeout=60000)
    js = page.evaluate
    def check_screen(index):
        page.wait_for_selector(f"#c{index} svg.chart")
        assert page.locator("article").count()==1
        assert page.locator('[aria-label="任务基准"]').input_value()=="综合"
        assert js("views[state.tab].eligible.length")==20
        assert "并排对照" not in page.locator("body").inner_text()
    check_screen(0)
    js("""const old=JSON.parse(localStorage.getItem('frontier.v2'))
    old.tab=2;old.cards[0].bench='Radar 4';old.cards[1].bench='LiveBench Coding'
    localStorage.setItem('frontier.v1',JSON.stringify(old));localStorage.removeItem('frontier.v2')""")
    page.reload(timeout=60000)
    check_screen(0)
    page.click('#tabs a:nth-child(2)')
    check_screen(1)
    assert page.url.endswith('global.html' if online else '#global')
    page.get_by_text("查看含单源的全球模型",exact=True).click()
    assert js("views[1].eligible.length===56")
    page.get_by_text("综合限多源",exact=True).click()
    page.click('#tabs a:first-child')
    check_screen(0)
    for w,h,t in [(390,844,"dark"),(1440,960,"light"),(3840,2160,"oled")]:
        page.set_viewport_size(dict(width=w,height=h))
        page.select_option("#theme",t)
        page.wait_for_timeout(150)
        assert js("document.body.scrollWidth<=innerWidth")
        assert js("document.body.className") == t
        assert js("""[...document.querySelectorAll('.chart')].every(node=>{
         const labels=[...node.querySelectorAll('text[style]')].map(e=>e.getBoundingClientRect())
         return labels.every((a,j)=>labels.slice(j+1).every(b=>a.right<=b.left||b.right<=a.left||a.top>=b.bottom||a.bottom<=b.top))
        })""")
        page.screenshot(path=str(Path(tmp)/f"{w}.png"))
        print(w,t,"ok")
    page.set_viewport_size(dict(width=1440,height=960))
    for preset in ["编程开发","Agent","数理研究","商业办公","综合均衡"]:
        page.select_option('[aria-label="预设"]',label=preset)
        assert js("views.every(v=>v.eligible.length>0)"),preset
    page.click(".primary")
    cost=page.locator("#wcost0 input[type=number]")
    cost.fill("")
    cost.press_sequentially("70")
    assert js("state.w.cost.code===70 && !state.linked")
    for expected in [0,70]:
        page.click("#wcost0 input[type=checkbox]")
        assert js("state.w.cost.code")==expected
    with page.expect_download() as evt:
        page.get_by_text("导出设置",exact=True).click()
    config=Path(tmp)/"config.json"
    evt.value.save_as(config)
    page.get_by_text("仅 AA",exact=True).click()
    assert js("views[0].eligible.length===8")
    assert js("views.every(v=>v.aa&&v.usd)")
    page.get_by_text("排除 AA",exact=True).click()
    assert js("views.every(v=>!v.aa)")
    with page.expect_file_chooser() as fc:
        page.get_by_text("导入设置",exact=True).click()
    fc.value.set_files(config)
    page.wait_for_function("views[0].eligible.length===20")
    page.click("#panel .close")
    page.click('#tabs a:nth-child(2)')
    check_screen(1)
    page.select_option('#c1 [aria-label="任务基准"]',label='LiveBench Coding')
    page.click("#c1 details summary")
    page.select_option('#c1 [aria-label="厂商"]',label="OpenAI")
    assert js("views[1].eligible.length===4")
    page.click("#share")
    link=page.locator("textarea").input_value()
    assert 'global.html#s=' in link
    page.goto((url+"global.html" if online else url)+"#"+link.split("#")[1],timeout=60000)
    js("localStorage.clear()")
    page.reload(timeout=60000)
    assert js("state.w.cost.code===70 && views[1].eligible.length===4")
    for text in ["↓ CSV","↓ JSON","↓ PNG"]:
        with page.expect_download() as evt:
            page.get_by_text(text,exact=True).first.click()
        assert evt.value.path().stat().st_size>300
    page.click("#sens summary")
    page.wait_for_selector("#sensitivity table")
    page.click("#raw summary")
    page.wait_for_selector("#rawdata td")
    page.goto(url.split("#")[0]+"#sources")
    page.reload(timeout=60000)
    assert page.locator("#review tbody tr").count()==50
    page.fill("#review-query","ProgramBench")
    assert page.locator("#review tbody tr:visible").count()>0
    page.goto(url.split("#")[0]+"#aa")
    page.reload(timeout=60000)
    assert js("views[0].eligible.length===8")
    assert page.locator("#aa-note tbody tr").count()==12
    assert "Artificial Analysis Intelligence Index v5.0.2" in page.locator("#plot0 svg").text_content()
    with page.expect_download() as png:
        page.get_by_text("↓ PNG",exact=True).first.click()
    assert png.value.path().stat().st_size>1000
    page.click('#tabs a:nth-child(2)')
    page.wait_for_selector('#c1 svg.chart')
    check_screen(1)
    page.get_by_text("AA 对照",exact=True).click()
    assert js("views[1].eligible.length===12")
    page.select_option('#c1 [aria-label="任务基准"]',label="Legal Research Bench v2")
    assert js("views[1].eligible.length===3 && views[1].points.length===8")
    assert not errors,errors
    if not online:
        assert not any(s.startswith("http") for s in requests)
    print("Presets, toggles, zero weights, filters, share, refresh, imports, exports, audit OK")
    snapshot = js("JSON.stringify(state)")
    for lang in ['en', 'es', 'pt', 'fr', 'ja', 'ru', 'zh-CN']:
        page.select_option('#language', lang)
        assert js('document.documentElement.lang') == lang
        assert js('JSON.stringify(state)') == snapshot
        assert js("document.querySelector('#toolbar select').value === state.preset")
        assert js("views[1].eligible.length === 3")
        if lang not in ('ja', 'zh-CN'):
            assert not js("/[一-龥]/.test(document.querySelector('main').innerText)")
    assert not errors, errors
    print("All seven languages preserved the active model comparison")
    browser.close()
