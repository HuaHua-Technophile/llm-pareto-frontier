"""uv run --with playwright python qa/browser.py [https://host/base/]"""

from pathlib import Path
import sys
import json
from urllib.parse import unquote
import tempfile
from playwright.sync_api import sync_playwright

LANGS = ["zh-CN", "en", "es", "pt", "fr", "ja", "ru"]
THEMES = ["light", "dark", "oled"]
WIDTHS = [
    (360, 800),
    (390, 844),
    (768, 1024),
    (1440, 900),
    (1920, 1080),
    (2560, 1440),
    (3840, 2160),
]
OUT = Path(tempfile.mkdtemp(prefix="pareto-check-"))
URL = (
    sys.argv[1]
    if len(sys.argv) > 1
    else Path("dist/llm-pareto-frontier.html").resolve().as_uri()
)
OFFLINE = URL.startswith("file:")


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


def monitor(page):
    failures = []
    page.on("pageerror", lambda e: failures.append(str(e)))
    page.on("console", lambda m: failures.append(m.text) if m.type == "error" else None)
    page.on("requestfailed", lambda r: failures.append((r.url[:200], r.failure)))
    page.on(
        "response",
        lambda r: failures.append((r.url[:200], r.status)) if r.status >= 400 else None,
    )
    if OFFLINE:
        page.context.set_offline(True)
        page.on(
            "request",
            lambda r: (
                failures.append(r.url[:200])
                if r.url.startswith(("http", "ws"))
                else None
            ),
        )
    page.set_default_timeout(12000)
    return failures


def open_chart(page):
    page.goto(URL, timeout=60000)
    page.wait_for_selector(".plot svg")
    page.evaluate("document.fonts.ready")
    wait_until_true(page, "Number(document.querySelector('.plot').dataset.gridY)>0")


def fonts(page):
    session = page.context.new_cdp_session(page)
    session.send("DOM.enable")
    session.send("CSS.enable")
    doc = session.send("DOM.getDocument")["root"]["nodeId"]
    nodes = session.send(
        "DOM.querySelectorAll", dict(nodeId=doc, selector=".plot svg text")
    )["nodeIds"]
    rendered = [
        font
        for node in nodes
        for font in session.send("CSS.getPlatformFontsForNode", dict(nodeId=node))[
            "fonts"
        ]
    ]
    print("Chart fonts", {(f["familyName"], f["isCustomFont"]) for f in rendered})
    # Both builds must render with installed fonts.
    for family in ("JetBrains Mono", "MiSans"):
        faces = [f for f in rendered if f["familyName"].startswith(family)]
        assert faces and all(f["glyphCount"] > 0 for f in faces), (family, rendered)
        assert all(f["isCustomFont"] is False for f in faces), (family, faces)
    session.detach()


def matrix(browser):
    page = browser.new_page(viewport=dict(width=1440, height=900))
    failures = monitor(page)
    open_chart(page)
    page.wait_for_timeout(450)
    print(
        "Timing",
        page.evaluate("""({
      fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null,
      navigation:performance.getEntriesByType('navigation')[0].loadEventEnd,
      requests:performance.getEntriesByType('resource').length
    })"""),
    )
    fonts(page)
    for i, (w, h) in enumerate(WIDTHS):
        page.set_viewport_size(dict(width=w, height=h))
        page.wait_for_timeout(300)
        grids = []
        for j, lang in enumerate(LANGS):
            page.locator(".language-select").click()
            page.locator(f'.language-menu [data-language="{lang}"]:visible').click()
            choose_theme(page, THEMES[(i + j) % len(THEMES)])
            page.wait_for_timeout(230)
            result = page.evaluate("""() => {
              const p=document.querySelector('.plot'),r=p.getBoundingClientRect()
              return {left:r.x,right:r.right,height:r.height,y:r.y+Number(p.dataset.gridY),
                width:Math.max(document.body.scrollWidth,document.documentElement.scrollWidth),
                lang:document.documentElement.lang,theme:document.querySelector('.hh-choice').dataset.choice,
                count:views[state.tab].eligible.length}
            }""")
            if j == 0 or w == 390:
                page.screenshot(path=str(OUT / f"{w}-{lang}.png"))
            assert (
                result["count"] == 20
                and result["lang"] == lang
                and result["theme"] == THEMES[(i + j) % len(THEMES)]
            ), result
            assert (
                result["width"] <= w and 0 <= result["left"] < result["right"] <= w + 1
            ), result
            assert 0 < result["y"] < 400 and result["height"] >= 240, result
            grids.append(round(result["y"]))
            assert not failures, failures
        print(w, grids, flush=True)
    page.close()


def palette(browser):
    page = browser.new_page(viewport=dict(width=390, height=844), color_scheme="light")
    errors = monitor(page)
    open_chart(page)
    # The narrow toggle must return directly to light after OLED.
    for expected in ("dark", "oled", "light"):
        page.locator(".hh-cycle").click()
        assert page.locator(".hh-choice").get_attribute("data-choice") == expected
    page.locator("html[data-artwork]").wait_for(state="attached")
    first = page.locator("html").get_attribute("data-artwork")
    page.wait_for_load_state("networkidle")
    page.reload()
    page.wait_for_selector(".art-trigger")
    page.locator("html[data-artwork]").wait_for(state="attached")
    assert page.locator("html").get_attribute("data-artwork") != first
    assert page.locator("html").get_attribute("data-art-color") == "-1"
    trigger = page.locator(".art-trigger")
    gallery = page.locator(".art-gallery button[data-art-id]")

    def gallery_ids():
        ids = gallery.evaluate_all("items => items.map(el => Number(el.dataset.artId))")
        assert sorted(ids) == list(range(57)), ids
        return ids

    trigger.click()
    order = gallery_ids()
    assert str(order[0]) == page.locator("html").get_attribute("data-artwork")
    page.keyboard.press("Escape")
    page.locator(".art-popup").wait_for(state="hidden")
    trigger.click()
    assert gallery_ids() == order
    scroller = page.locator(".art-content")
    assert scroller.evaluate("el => el.scrollHeight > el.clientHeight")
    gallery.last.scroll_into_view_if_needed()
    gallery.last.locator("canvas[data-variant]").wait_for()
    assert scroller.evaluate("el => el.scrollTop > 0")
    assert page.locator(".art-popup").evaluate("""el => {
      const head = el.querySelector('.art-head')
      return el.offsetHeight <= Math.min(480, innerHeight * 0.68) + 2 &&
        head.getBoundingClientRect().bottom < el.getBoundingClientRect().top
    }""")
    scroller.evaluate("el => el.scrollTop = 0")
    swatches = page.locator(".art-swatches button[data-color-id]")
    ids = swatches.evaluate_all("items => items.map(el => Number(el.dataset.colorId))")
    assert ids == [0, 8, 7, 6, 5, 4, 10, 11, 2, 3, 1, 9], ids
    follow = page.locator(".art-follow input")
    remember = page.locator(".art-remember input")
    assert not remember.is_checked() and not follow.is_checked()
    page.locator(".art-remember").click()
    assert remember.is_checked()
    preview = page.locator(".art-gallery canvas").first
    preview.scroll_into_view_if_needed()
    gallery.first.locator("canvas[data-variant]").wait_for()
    original = preview.evaluate("c => c.toDataURL()")
    for color in (5, 10, 11):
        button = page.locator(f'.art-swatches button[data-color-id="{color}"]')
        button.click()
        assert button.get_attribute("aria-pressed") == "true"
        assert page.evaluate("localStorage.getItem('art-accent')") == str(color)
    accent = button.evaluate("el => el.style.getPropertyValue('--swatch').trim()")
    assert preview.evaluate("c => c.toDataURL()") == original
    assert page.locator(".art-marker").count() == 2
    page.locator(".art-follow").click()
    assert follow.is_checked() and gallery_ids() == order
    preview.scroll_into_view_if_needed()
    wait_until_true(page, "document.querySelector('.art-gallery canvas').dataset.variant?.endsWith(':11')")
    assert preview.evaluate("c => c.toDataURL()") != original
    selected = page.locator('.art-gallery button[data-art-id="56"]')
    selected.click()
    wait_until_true(page, "document.documentElement.dataset.artwork==='56'")
    # The final gallery entry still uses its original preference ID across versions.
    assert page.evaluate("localStorage.getItem('journal-art')") == "72"
    assert gallery_ids() == order
    assert selected.get_attribute("aria-pressed") == "true"
    page.evaluate("""async () => {
      const markers = [...document.querySelectorAll('.art-marker')]
      await Promise.all(markers.flatMap(m => m.getAnimations().map(a => a.finished)))
      for (const marker of markers) {
        const target = marker.closest('button').querySelector('i,canvas').getBoundingClientRect()
        const ring = marker.getBoundingClientRect()
        for (const edge of ['top', 'left', 'bottom', 'right']) {
          if (ring[edge] !== target[edge]) throw new Error('Misaligned selection ' + edge)
        }
      }
    }""")
    page.keyboard.press("Escape")
    page.wait_for_load_state("networkidle")
    page.reload()
    page.wait_for_selector(".art-trigger")
    wait_until_true(page, "document.documentElement.dataset.artwork==='56'")
    wait_until_true(page, f"getComputedStyle(document.body).getPropertyValue('--accent').trim()==={json.dumps(accent)}")
    choose_theme(page, "oled")
    wait_until_true(page, """(() => {
      const canvas = document.querySelector('.hh-sky canvas')
      return canvas.height > 0 && canvas.getContext('2d').getImageData(0,0,1,1).data.join() === '0,0,0,255'
    })()""")
    page.locator(".art-trigger").click()
    assert page.locator(".art-gallery").count() == 0
    page.keyboard.press("Escape")
    choose_theme(page, "dark")
    page.locator(".art-trigger").click()
    refreshed = gallery_ids()
    assert refreshed[0] == 56 and refreshed[1:] != [i for i in order if i != 56]
    assert selected.get_attribute("aria-pressed") == "true"
    page.locator(".art-reset").click()
    assert gallery_ids() == refreshed
    wait_until_true(page, "document.documentElement.dataset.artwork==='0'")
    assert not remember.is_checked() and not follow.is_checked()
    page.locator(".art-close").click()
    assert not errors, errors
    print("Palette, reload, OLED, restored background and reset OK", flush=True)
    page.close()


def touch(browser):
    page = browser.new_page(
        viewport=dict(width=390, height=844),
        has_touch=True,
        is_mobile=True,
        device_scale_factor=2,
        reduced_motion="reduce",
    )
    failures = monitor(page)
    open_chart(page)
    page.wait_for_timeout(500)
    assert "Ctrl" not in page.locator("body").inner_text()
    session = page.context.new_cdp_session(page)
    box = page.locator(".plot").bounding_box()
    x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2

    def pinch(kind, gap):
        session.send(
            "Input.dispatchTouchEvent",
            dict(
                type=kind,
                touchPoints=[
                    dict(x=x + i * gap, y=y + i * gap, id=i + 2) for i in (-1, 1)
                ]
                if gap
                else [],
            ),
        )

    def points():
        return page.evaluate(
            """[...document.querySelectorAll('[data-point]')].map(e=>[e.dataset.x,e.dataset.y])"""
        )

    before = points()
    pinch("touchStart", 20)
    for delta in range(25, 90, 5):
        pinch("touchMove", delta)
        page.wait_for_timeout(18)
    pinch("touchEnd", 0)
    page.wait_for_timeout(350)
    assert before and before != points(), "Touch zoom did not move points"
    page.locator("[data-action=reset]").tap()
    page.wait_for_timeout(450)
    assert before == points()
    px, py = map(float, before[0])
    page.touchscreen.tap(box["x"] + px, box["y"] + py)
    page.wait_for_timeout(300)
    first = page.locator("button[data-point]").first
    if page.locator(".choices").count():
        point = first.get_attribute("data-point")
        page.locator(f'.choices button[data-id="{point}"]').tap()
    assert first.get_attribute("aria-pressed") == "true"
    assert page.locator("#selection table tbody tr").count() == 1
    page.screenshot(path=str(OUT / "touch.png"))
    page.locator("#rank > summary").tap()
    page.wait_for_selector("#rank table")
    table = page.locator("#rank table")
    original = table.locator("tbody td").first.bounding_box()["x"]
    assert 390 < table.bounding_box()["width"] <= 1800
    page.locator("#rank .scroll").evaluate("el=>el.scrollLeft=500")
    assert page.locator("#rank .scroll").evaluate("el=>el.scrollLeft") > 0
    assert abs(table.locator("tbody td").first.bounding_box()["x"] - original) < 1
    page.locator("#rank .scroll").evaluate("el=>el.scrollLeft=0")
    table.locator("tbody tr:first-child button[aria-expanded]").tap()
    assert table.locator("tr.expanded dd").count() > 1
    page.locator("#rank .columns > summary").tap()
    count = table.locator("thead th").count()
    page.locator("#rank .columns .el-checkbox").first.tap()
    assert table.locator("thead th").count() == count - 1
    assert not failures, failures
    page.close()


def interactions(browser):
    page = browser.new_page(viewport=dict(width=1440, height=900))
    failures = monitor(page)
    open_chart(page)
    page.wait_for_timeout(600)

    def positions():
        return page.evaluate(
            """[...document.querySelectorAll('button[data-point]')].map(e=>[+e.dataset.x,+e.dataset.y])"""
        )

    def action(name):
        page.locator(f'[data-action="{name}"]').click()
        page.wait_for_timeout(300)

    def xy(x, y):
        box = page.locator(".plot").bounding_box()
        return box["x"] + x, box["y"] + y

    initial = positions()
    assert len(initial) == 20
    first = page.locator("button[data-point]").first
    first.focus()
    first.press("Enter")
    assert first.get_attribute("aria-pressed") == "true"
    first.press("Space")
    assert first.get_attribute("aria-pressed") == "false"
    action("zoom-in")
    assert initial != positions()
    action("reset")
    assert initial == positions()
    box = page.locator(".plot").bounding_box()
    x, y = xy(box["width"] / 2, box["height"] / 2)
    page.mouse.move(x, y)
    scroll = page.locator("main.reader")
    before = scroll.evaluate("el => el.scrollTop")
    page.mouse.wheel(0, -120)
    page.wait_for_timeout(300)
    magnified = positions()

    def spans(data):
        return [max(axis) - min(axis) for axis in zip(*data)]

    assert all(a > b for a, b in zip(spans(magnified), spans(initial)))
    page.mouse.wheel(0, 120)
    page.wait_for_timeout(300)
    assert all(a < b for a, b in zip(spans(positions()), spans(magnified)))
    assert scroll.evaluate("el => el.scrollTop") == before
    action("reset")
    assert positions() == initial
    page.mouse.move(x, y)
    page.keyboard.down("Control")
    page.mouse.wheel(0, -130)
    page.keyboard.up("Control")
    page.wait_for_timeout(300)
    zoomed = positions()
    assert initial != zoomed
    # Leave room for an 80px drag without hitting the axis boundary.
    action("zoom-in")
    zoomed = positions()
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x + 80, y + 40, steps=12)
    page.mouse.up()
    page.wait_for_timeout(300)
    assert zoomed != positions()
    assert abs(positions()[0][0] - zoomed[0][0] - 80) < 2
    action("reset")
    action("full")
    assert page.locator(".frontier-chart").bounding_box()["width"] >= 1438
    action("full")
    action("brush")
    px, py = positions()[0]
    page.mouse.move(*xy(px - 8, py - 8))
    page.mouse.down()
    page.mouse.move(*xy(px + 8, py + 8), steps=10)
    page.mouse.up()
    page.wait_for_timeout(300)
    assert first.get_attribute("aria-pressed") == "true"
    page.click("#tabs a:nth-child(2)")
    page.wait_for_selector("#plot1 svg")
    fixture = [
        dict(
            model="QA " + name,
            effort="high",
            id=f"QA {name} · high",
            org="AA",
            vendor="Synthetic",
            region="QA",
            bench="AA synthetic",
            domain="code",
            n=10,
            score=70 if name == "three" else 50,
            usd=2 if name == "three" else 1,
            repeats=1,
            url="https://artificialanalysis.ai/",
        )
        for name in ("one", "two", "three")
    ]
    page.click("#weights-open")
    with page.expect_file_chooser() as fc:
        page.get_by_text("导入授权 AA", exact=True).click()
    fc.value.set_files(
        dict(
            name="synthetic.json",
            mimeType="application/json",
            buffer=json.dumps(fixture).encode(),
        )
    )
    wait_until_true(page, "state.w.ab['AA synthetic']===100")
    page.locator(".el-drawer__close-btn:visible").click()
    page.wait_for_selector(".el-drawer:visible", state="hidden")
    page.locator('.el-select:has([aria-label="任务基准"]):visible').first.click()
    page.locator(".el-select-dropdown__item:visible").get_by_text(
        "AA synthetic", exact=True
    ).click()
    page.wait_for_selector("button[data-point]", state="attached")
    page.wait_for_timeout(400)
    _, a, b = positions()
    assert a == b
    page.mouse.click(*xy(*a))
    choices = page.locator(".choices button[data-id]")
    assert choices.count() == 2
    for item in fixture[:2]:
        page.locator(f'.choices button[data-id="{item["id"]}"]').click()
        assert (
            page.locator(f'button[data-point="{item["id"]}"]').get_attribute(
                "aria-pressed"
            )
            == "true"
        )
    page.click("#share")
    link = unquote(page.locator("textarea").input_value())
    stored = page.evaluate("JSON.stringify(localStorage)")
    for private in ("AA synthetic", "QA one", "QA two", "QA three", "Synthetic"):
        assert private not in link and private not in stored, private
    assert json.loads(link.split("#s=")[1])["selected"] == []
    assert not failures, failures
    print(
        "Mouse zoom, pan, brush, keyboard, fullscreen and coincident imported points OK",
        flush=True,
    )
    page.close()


def appearance(browser):
    page = browser.new_page(viewport=dict(width=1440, height=900))
    failures = monitor(page)
    open_chart(page)
    choose_theme(page, "light")
    for mode in ["dark", "light"]:
        page.emulate_media(color_scheme=mode)
        wait_until_true(
            page, "document.body.className==='light' && state.theme==='light'"
        )
    page.click("#filters")
    colors = page.locator(".el-drawer .el-color-picker")
    for i, value in enumerate(["#7c3aed", "#e8eeff"]):
        colors.nth(i).click()
        menu = page.locator(".color-options:visible")
        menu.locator("input").fill(value)
        menu.locator(".el-color-footer__btn").click()
        menu.wait_for(state="hidden")
    page.locator(".el-drawer__close-btn:visible").click()
    for iteration in range(2):
        wait_until_true(
            page,
            "getComputedStyle(document.body).getPropertyValue('--accent').trim()==='#7c3aed'",
        )
        wait_until_true(
            page,
            "getComputedStyle(document.body).getPropertyValue('--custom').trim()==='#e8eeff'",
        )
        wait_until_true(page, "document.querySelector('.hh-choice').dataset.choice==='light'")
        if not iteration:
            page.wait_for_timeout(900)
            page.reload(timeout=60000)
            page.wait_for_selector(".plot svg")
    assert not failures, failures
    page.close()


def optics(browser, fallback=False):
    page = browser.new_page(viewport=dict(width=1440, height=900))
    failures = monitor(page)
    if fallback:
        # Chrome can expose a software WebGPU adapter even without WebGL.
        page.add_init_script("Object.defineProperty(navigator, 'gpu', {value:undefined})")
    open_chart(page)
    page.wait_for_timeout(650)

    def check_fallback(solid=False):
        wait_until_true(
            page,
            "document.documentElement.dataset.optics==='frost' && !document.querySelector('.hh-lens, .hh-optics canvas')",
        )
        assert page.locator(".plot svg").first.is_visible()
        assert page.locator(".lens").evaluate_all(
            """(els, solid) => els.length > 0 && els.every(e =>
              getComputedStyle(e).backdropFilter === (solid ? 'none' : 'blur(16px)'))""", solid
        )
        assert not failures, failures

    if fallback:
        check_fallback()
        page.close()
        return
    wait_until_true(page, "document.documentElement.dataset.optics==='liquid'")
    fonts(page)

    def check(name):
        page.wait_for_timeout(450)
        # A theme or resize can replace the renderer between two calls.
        # Read the texture, tint and panel geometry in one animation state.
        for _ in range(60):
            geometry = page.evaluate("""()=>{
              const visible = selector => [...document.querySelectorAll(selector)].filter(e=>e.offsetWidth)
              const rects = els => els.map(e=>{
                const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]})
              const panels=visible('.lens'), proxies=visible('.hh-header')
              const renderer=window.__liquidGLRenderer__
              const canvas=renderer?.canvas
              const sheets=visible('main.reader .sheet')
              return {a:rects(panels), b:rects(proxies), mode:document.documentElement.dataset.mode,
               ready:!!(document.documentElement.dataset.optics==='liquid' && renderer?.hasTexture &&
                canvas.isConnected && canvas.width && canvas.height && getComputedStyle(canvas).opacity==='1'),
               strip:panels[0]?.hasAttribute('data-strip'),
               tints:renderer?.lenses.filter(l=>l.el.matches('.hh-header')).map(l=>l.options.tint),
               segmented:visible('.hh-sheet').length>0 && panels.length===1 && panels[0].matches('header') && sheets.length>=5 &&
                sheets.every(el=>getComputedStyle(el).backdropFilter==='none') &&
                getComputedStyle(document.querySelector('main.reader')).backgroundColor==='rgba(0, 0, 0, 0)',
               filter:canvas && getComputedStyle(canvas).filter,
               oldFilters:panels.some(e=>getComputedStyle(e).backdropFilter!=='none'),
               canvases:document.querySelectorAll('canvas').length}
            }""")
            light = geometry["mode"] == "light"
            tint = [0, 0, 0, 0.02] if geometry['strip'] else ([1, 1, 1, 0.32] if light else [0, 0, 0, 0.32])
            if geometry["ready"] and geometry["a"] and len(geometry["a"]) == len(geometry["b"]):
                delta = max(
                    abs(x - y)
                    for a, b in zip(geometry["a"], geometry["b"])
                    for x, y in zip(a, b)
                )
                if delta < 1.1 and geometry.get("tints") == [tint] * len(geometry["a"]):
                    break
            page.wait_for_timeout(100)
        else:
            raise AssertionError((name, geometry))
        assert geometry["ready"] and not geometry["oldFilters"], geometry
        assert geometry["segmented"], geometry
        assert geometry["mode"] in ("light", "dark", "oled"), geometry
        expected_filter = "none"
        assert geometry["filter"] == expected_filter, geometry
        page.screenshot(path=str(OUT / (name + ".png")))
        print(name, geometry["canvases"], delta, flush=True)
        return geometry["canvases"]

    count = check("glass")
    page.locator(".art-trigger").click()
    popup = page.locator(".art-popup")
    popup.wait_for(state="visible")
    assert popup.locator(":scope > canvas").count()==0
    assert "blur(" in popup.evaluate("el=>getComputedStyle(el).backdropFilter")
    popup.evaluate("el => Promise.all(el.getAnimations().map(a => a.finished))")
    anchor = popup.bounding_box()
    page.locator('.art-swatches button[data-color-id="7"]').click()
    assert popup.bounding_box() == anchor
    page.locator(".art-system").click()
    assert popup.bounding_box() == anchor
    page.keyboard.press("Escape")
    popup.wait_for(state="hidden")
    page.mouse.move(0, 0)
    page.wait_for_timeout(650)
    def position():
        return page.evaluate("""() => {
          const main=document.querySelector('main.reader')
          const bar=document.querySelector('header.lens')
          return {top:main.getBoundingClientRect().top, bar:bar.getBoundingClientRect().top,
                  y:main.scrollTop, sky:document.querySelector('.hh-sky').getBoundingClientRect().top,
                  windowY:scrollY}
        }""")

    initial = position()
    assert abs(initial["bar"] - 4) < 1, initial
    # A drawer lives inside the fixed frame. Its native scroll must not also
    # drive the main panel or its background, even at the end or on the mask.
    page.click("#weights-open")
    drawer = page.locator(".el-drawer__body:visible")
    drawer.wait_for()
    page.wait_for_timeout(450)
    box = drawer.bounding_box()

    def scroll_offsets():
        pos = position()
        return pos["y"], pos["sky"], pos["windowY"]

    # Sample both directions at mid-transition, independently of frame rate.
    heights = page.locator(".weight-group").evaluate_all("""async groups => {
      const sample = () => groups.map(g => g.querySelector('.weight-content').offsetHeight)
      const start = sample()
      const frames = []
      for (let pass = 0; pass < 2; pass++) {
        groups.forEach(g => g.querySelector('button').click())
        await Promise.resolve()
        const animations = groups.flatMap(g => g.getAnimations({subtree:true}))
        for (const a of animations) {
          a.pause()
          a.currentTime = a.effect.getTiming().duration / 2
        }
        frames.push(sample())
        animations.forEach(a => a.finish())
        frames.push(sample())
      }
      return [start, ...frames]
    }""")
    assert [h > 0 for h in heights[0]] == [True, True, False, False, False, False]
    for start, mid, end, reverse, restored in zip(*heights):
        assert restored == start and min(start, end) == 0
        assert 0 < mid < max(start, end) and 0 < reverse < max(start, end), heights

    frozen = scroll_offsets()
    page.mouse.move(box["x"] + 8, box["y"] + 60)
    page.mouse.wheel(0, 120)
    wait_until_true(page, "document.querySelector('.el-drawer__body').scrollTop > 0")
    page.wait_for_timeout(350)
    assert scroll_offsets() == frozen
    drawer.evaluate("el => el.scrollTop = el.scrollHeight")
    for x, y in [(box["x"] + 8, box["y"] + 60), (box["x"] + 30, 25), (40, 200)]:
        page.mouse.move(x, y)
        page.mouse.wheel(0, 120)
        page.wait_for_timeout(350)
        assert scroll_offsets() == frozen
    page.click(".el-drawer__close-btn:visible")
    drawer.wait_for(state="hidden")

    # A notch over the bar should produce intermediate frames and move the
    # background with the content, while the page and the bar stay fixed.
    page.evaluate("""() => {
      const m = document.querySelector("main.reader")
      window.wheelFrames = []
      m.addEventListener("scroll", () => window.wheelFrames.push(m.scrollTop))
    }""")
    page.mouse.move(35, initial["bar"] + 20)
    page.mouse.wheel(0, 120)
    wait_until_true(page, "document.querySelector('main.reader').scrollTop===120")
    assert page.evaluate("wheelFrames.some(y=>y>0 && y<120)")
    assert position()["sky"] < 0
    page.mouse.move(0, 0)
    page.wait_for_timeout(600)
    for i, scroll in enumerate([280, 1400, 0]):
        page.locator("main.reader").evaluate("(el,y)=>el.scrollTo(0,y)", scroll)
        assert check("scroll" + str(i)) == count
        current = position()
        assert current["top"] == initial["top"] and current["bar"] == initial["bar"]
        assert current["windowY"] == 0 and (current["y"] > 0) == bool(scroll)
        assert (current["sky"] < 0) == bool(scroll), current
        assert -current["sky"] <= current["y"] * 0.14 + 0.1, current
    page.evaluate("document.documentElement.style.zoom='125%'")
    page.evaluate("window.dispatchEvent(new Event('resize'))")
    check("zoom")
    page.evaluate("document.documentElement.style.zoom=''")
    page.set_viewport_size(dict(width=390, height=844))
    check("portrait")
    assert page.evaluate("""() => {
      const c=document.querySelector('.hh-sky canvas'), r=c.getBoundingClientRect()
      return c.width===c.height && r.width===r.height && r.height===innerHeight &&
        r.left<=0 && r.right>=innerWidth && r.top===0
    }""")
    assert page.evaluate("""()=>document.querySelector('.tool-actions').getBoundingClientRect().top >=
        document.querySelector('main.reader').getBoundingClientRect().bottom""")
    page.set_viewport_size(dict(width=844, height=390))
    check("landscape")
    page.set_viewport_size(dict(width=1440, height=900))
    for t in ["dark", "oled", "light"]:
        choose_theme(page, t)
        if t == "oled":
            check_fallback(True)
        else:
            assert check("glass" + t) == count
    choose_theme(page, "light")
    for mode in ["dark", "light"]:
        page.emulate_media(color_scheme=mode)
        wait_until_true(page, "document.documentElement.dataset.mode==='light'")
        assert check("system" + mode) == count
    page.emulate_media(reduced_motion="reduce")
    check_fallback()
    page.emulate_media(reduced_motion="no-preference")
    wait_until_true(page, "document.documentElement.dataset.optics==='liquid'")
    assert check("resume") == count
    assert not failures, failures
    page.close()


if __name__ == "__main__":
    print(URL, OUT, flush=True)
    with sync_playwright() as pw:
        chrome = pw.chromium.launch(channel="chrome")
        matrix(chrome)
        palette(chrome)
        appearance(chrome)
        interactions(chrome)
        touch(chrome)
        chrome.close()
        accelerated = pw.chromium.launch(
            channel="chrome", args=["--enable-unsafe-swiftshader"]
        )
        optics(accelerated)
        accelerated.close()
        fallback = pw.chromium.launch(channel="chrome", args=["--disable-webgl", "--disable-webgpu"])
        optics(fallback, True)
        fallback.close()
