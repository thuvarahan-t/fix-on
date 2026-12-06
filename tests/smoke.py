"""V2 integration checks; fictional data only."""
from pathlib import Path
from threading import Thread
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(ROOT)))
Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 1440, "height": 1000}, locale="en-LK", timezone_id="Asia/Colombo", reduced_motion="reduce")
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(f"http://127.0.0.1:{server.server_port}/", wait_until="domcontentloaded")
        page.locator("#v-home").wait_for(state="visible")
        assert page.locator(".tile-main").count() == 8
        assert page.locator(".tiles.popular img.service-photo").count() == 8
        page.wait_for_function("[...document.querySelectorAll('.tiles.popular img')].every(i=>i.complete && i.naturalWidth>0)")
        page.locator("#serviceExpand").click()
        assert page.locator(".tile-main").count() == 27
        page.locator("#serviceSearch").fill("plumber")
        assert page.locator(".tile-main").count() == 1
        page.locator("#serviceSearch").fill("")
        page.locator("#serviceExpand").click()
        page.locator(".demo-banner button").click()
        page.locator('[data-cat="electrician"]').first.click()
        page.locator("#plist .provider").first.wait_for()
        page.locator("#resultArea").select_option("Kattankudy")
        assert page.locator("#plist .provider").count() == 1
        page.locator("#resultArea").select_option("")
        assert page.locator("#plist .provider").count() == 3
        page.locator("#resultDate").fill("2020-01-01")
        assert page.locator("#plist .provider").count() == 0
        page.locator("#resultDate").fill("")
        page.locator('[data-pick="p1"]').click()
        page.locator("#v-book").wait_for(state="visible")
        page.locator("#address").fill("Fictional demo address")
        page.locator("#problem").fill("Demo light repair only")
        page.locator("#when").fill("2020-01-01T09:00")
        page.locator('#form button[type=submit]').click()
        assert page.locator("#e-when").inner_text().strip()
        next_time = page.evaluate('toLocal(nextFree(FX.load().providers.find(p=>p.id==="p1")).getTime())')
        page.locator("#when").fill(next_time)
        page.locator('#form button[type=submit]').click()
        page.locator("[data-confirm-request]").click()
        page.locator("#v-sent").wait_for(state="visible")
        booking = page.evaluate("FX.load().bookings[0]")
        assert booking["status"] == "accepted" and booking["provider"] == "p1"
        assert page.evaluate("(b)=>busyAt(FX.load().providers.find(p=>p.id===b.provider),b.when+3600000,b.when+10800000)", booking)
        page.evaluate('go("provider")')
        page.locator("#v-provider").wait_for(state="visible")
        page.locator("#demoProviderSelect").select_option("p1")
        job = page.locator('[data-job="'+booking["id"]+'"]')
        job.click()
        job.click()
        page.locator("#amount-"+booking["id"]).fill("2200")
        job.click()
        assert page.evaluate('(id)=>FX.load().bookings.find(b=>b.id===id).status',booking["id"]) == "completed"
        page.evaluate('go("bookings")')
        page.locator('[data-rate="'+booking["id"]+'"][data-stars="5"]').click()
        assert page.evaluate('(id)=>FX.load().bookings.find(b=>b.id===id).rating',booking["id"]) == 5
        page.evaluate('go("admin")')
        page.locator("#v-admin").wait_for(state="visible")
        page.locator("[data-application]").first.click()
        assert page.evaluate('FX.load().applications.some(a=>a.status==="approved")')
        page.evaluate('go("home")')
        page.locator('.top [data-lang="ta"]').click()
        assert page.locator("html").get_attribute("lang") == "ta"
        for width in [320,390,768,1440]:
            page.set_viewport_size({"width":width,"height":900})
            page.wait_for_timeout(150)
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+2"), f"Overflow at {width}px"
        page.locator('.top [data-lang="si"]').click()
        assert page.locator("html").get_attribute("lang") == "si"
        page.locator('.top [data-lang="en"]').click()
        assert not errors, errors
        browser.close()
    print("PASS: photo assets, service search, location/date filters, booking, overlap rejection, role transitions, rating, approval, languages and responsive layout")
finally:
    server.shutdown()
