"""Optional: Python Playwright and a local Chrome installation, no user profile."""

from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
import sys
import struct
import json
from xml.etree import ElementTree


# Playwright's string-based waiting helper uses eval for repeated checks.
# Evaluate each predicate via CDP without bypassing the offline CSP.
def choose_theme(page, mode):
    group = page.locator(".hh-choice")
    button = group.locator(".hh-cycle")
    if page.evaluate("matchMedia('(max-width:760px)').matches"):
        button.wait_for(state="visible")
        for _ in range(4):
            if group.get_attribute("data-choice") == mode:
                break
            button.click()
    else:
        group.locator("label").nth(["light", "dark", "oled"].index(mode)).click()
    assert group.get_attribute("data-choice") == mode


def wait_until_true(page, expression):
    for _ in range(120):
        if page.evaluate(expression):
            return
        page.wait_for_timeout(100)
    raise AssertionError(expression)


with sync_playwright() as pw, TemporaryDirectory() as tmp:
    browser = pw.chromium.launch(channel="chrome", headless=True)
    page = browser.new_page(accept_downloads=True)
    page.set_default_timeout(15000)
    errors, requests = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: requests.append(r.url))
    online = len(sys.argv) > 1
    if not online:
        page.context.set_offline(True)
    url = (
        sys.argv[1]
        if online
        else Path("dist/llm-pareto-frontier.html").resolve().as_uri()
    )
    page.goto(url, timeout=60000)
    js = page.evaluate

    def choose(name, label):
        page.locator(f'.el-select:has([aria-label="{name}"]):visible').first.click()
        page.locator(".el-select-dropdown__item:visible").get_by_text(
            label, exact=True
        ).first.click()
        page.wait_for_timeout(200)

    def close_drawer():
        page.locator(".el-drawer__close-btn:visible").click()
        page.wait_for_selector(".el-drawer:visible", state="hidden")

    def check_screen(index):
        page.wait_for_selector(f"#plot{index}.plot svg")
        assert page.locator("article").count() == 1
        assert js("state.cards[state.tab].bench") == "综合"
        assert (
            "综合"
            in page.locator(".el-select:visible")
            .filter(has=page.locator('[aria-label="任务基准"]'))
            .first.inner_text()
        )
        assert js("views[state.tab].eligible.length") == 20
        assert page.locator("#paired").get_attribute("aria-pressed") == "false"
        assert page.locator(".graph").count() == 1

    check_screen(0)
    js("""const old=JSON.parse(localStorage.getItem('frontier.v2'))
    old.tab=2;old.cards[0].bench='Radar 4';old.cards[1].bench='LiveBench Coding'
    localStorage.setItem('frontier.v1',JSON.stringify(old));localStorage.removeItem('frontier.v2')""")
    page.reload(timeout=60000)
    check_screen(0)
    page.click("#tabs a:nth-child(2)")
    check_screen(1)
    assert page.url.endswith("global.html" if online else "#global")
    page.get_by_text("查看含单源的全球模型", exact=True).click()
    assert js("views[1].eligible.length===56")
    page.click("#filters")
    page.locator(".el-drawer").get_by_text("综合限多源", exact=True).click()
    close_drawer()
    assert js("views[1].eligible.length===20")
    page.click("#tabs a:first-child")
    check_screen(0)
    for w, h, t in [(390, 844, "dark"), (1440, 960, "light"), (3840, 2160, "oled")]:
        page.set_viewport_size(dict(width=w, height=h))
        choose_theme(page, t)
        page.wait_for_timeout(400)
        assert js("document.body.scrollWidth<=innerWidth")
        assert (
            js('document.querySelector(".hh-choice").dataset.choice')
            == js("state.theme")
            == js("document.body.className")
            == t
        )
        assert js("""[...document.querySelectorAll('.plot')].every(node=>{
         const labels=node.getLabels()
         return labels.length>0 && labels.every((a,j)=>labels.slice(j+1).every(b=>a.right<=b.left||b.right<=a.left||a.top>=b.bottom||a.bottom<=b.top))
        })""")
        page.screenshot(path=str(Path(tmp) / f"{w}.png"))
        print(w, t, "ok")
    page.set_viewport_size(dict(width=1440, height=960))
    for preset in ["编程开发", "Agent", "数理研究", "商业办公", "综合均衡"]:
        choose("预设", preset)
        assert js("views.every(v=>v.eligible.length>0)"), preset
    page.click("#weights-open")
    cost = page.locator("#wcost0 input[role=spinbutton]")
    cost.fill("")
    cost.press_sequentially("70")
    cost.press("Tab")
    assert js("state.w.cost.code===70 && !state.linked")
    for expected in [0, 70]:
        page.click("#wcost0 .el-checkbox")
        assert js("state.w.cost.code") == expected
    with page.expect_download() as evt:
        page.get_by_text("导出设置", exact=True).click()
    config = Path(tmp) / "config.json"
    evt.value.save_as(config)
    page.get_by_text("仅 AA", exact=True).click()
    assert js("views[0].eligible.length===8")
    assert js("views.every(v=>v.aa&&v.usd)")
    page.get_by_text("排除 AA", exact=True).click()
    assert js("views.every(v=>!v.aa)")
    with page.expect_file_chooser() as fc:
        page.get_by_text("导入设置", exact=True).click()
    fc.value.set_files(config)
    wait_until_true(page, "views[0].eligible.length===20")
    close_drawer()
    page.click("#tabs a:nth-child(2)")
    check_screen(1)
    choose("任务基准", "LiveBench Coding")
    page.click("#filters")
    choose("厂商", "OpenAI")
    close_drawer()
    assert js("views[1].eligible.length===4")
    page.click("#share")
    link = page.locator("textarea").input_value()
    assert ("global.html#s=" if online else url + "#s=") in link
    page.goto(
        (url + "global.html" if online else url) + "#" + link.split("#")[1],
        timeout=60000,
    )
    js("localStorage.clear()")
    page.reload(timeout=60000)
    page.wait_for_selector("#plot1 svg")
    assert js("state.w.cost.code===70 && views[1].eligible.length===4")
    for text in ["CSV", "JSON", "PNG", "SVG"]:
        with page.expect_download() as evt:
            if text in ("SVG", "PNG"):
                page.locator(f'[data-action="{text.lower()}"]').first.click()
            else:
                page.get_by_text(text, exact=True).first.click()
        assert evt.value.path().stat().st_size > 300
        data = evt.value.path().read_bytes()
        if text == "PNG":
            assert data.startswith(b"\x89PNG\r\n\x1a\n")
            width, height = struct.unpack(">II", data[16:24])
            assert (
                width >= 2 * page.locator(".plot").bounding_box()["width"]
                and height >= 800
            )
            print("PNG", width, height)
        if text == "SVG":
            assert ElementTree.fromstring(data).tag.endswith("svg")
            assert b"JetBrains Mono" in data and b"MiSans" in data
        if text == "JSON":
            assert json.loads(data)["result"]
        if text == "CSV":
            assert b"GPT" in data
    page.click("#sens summary")
    page.wait_for_selector("#sensitivity table")
    page.click("#raw summary")
    page.wait_for_selector("#rawdata td")
    page.goto(url.split("#")[0] + "#sources")
    page.reload(timeout=60000)
    page.wait_for_selector("#review tbody tr")
    assert page.locator("#review tbody tr").count() == 50
    page.fill("#review-query", "ProgramBench")
    assert page.locator("#review tbody tr:visible").count() > 0
    page.goto(url.split("#")[0] + "#aa")
    page.reload(timeout=60000)
    page.wait_for_selector("#aa-note tbody tr", state="attached")
    assert js("views[0].eligible.length===8")
    assert page.locator("#aa-note tbody tr").count() == 12
    assert (
        "Artificial Analysis Intelligence Index v5.0.2"
        in page.locator("#plot0 svg").text_content()
    )
    with page.expect_download() as png:
        page.locator("[data-action=png]").first.click()
    assert png.value.path().stat().st_size > 1000
    page.click("#tabs a:nth-child(2)")
    page.wait_for_selector("#plot1.plot svg")
    check_screen(1)
    page.get_by_text("AA 对照", exact=True).click()
    assert js("views[1].eligible.length===12")
    choose("任务基准", "Legal Research Bench v2")
    assert js("views[1].eligible.length===3 && views[1].points.length===8")
    assert not errors, errors
    if not online:
        assert not any(s.startswith("http") for s in requests)
    print(
        "Presets, toggles, zero weights, filters, share, refresh, imports, exports, audit OK"
    )
    snapshot = js("JSON.stringify(state)")
    for lang in ["en", "es", "pt", "fr", "ja", "ru", "zh-CN"]:
        page.locator(".language-select").click()
        page.locator(f'.language-menu [data-language="{lang}"]:visible').click()
        assert js("document.documentElement.lang") == lang
        assert js("JSON.stringify(state)") == snapshot
        assert js("state.preset") == json.loads(snapshot)["preset"]
        assert page.locator(".el-select[data-value]:visible").first.get_attribute(
            "data-value"
        ) == js("state.preset")
        assert js("views[1].eligible.length === 3")
        if lang not in ("ja", "zh-CN"):
            assert not js("/[一-龥]/.test(document.querySelector('main').innerText)")
    assert not errors, errors
    print("All seven languages preserved the active model comparison")
    browser.close()
