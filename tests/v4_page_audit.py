"""V4 page-by-page browser audit; every portal route in three languages and five widths."""
import json
import tempfile
import threading
import re
from datetime import datetime, timedelta
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from backend.service import Marketplace, ZONE
from backend.server import make_server
from tests.portal_smoke import settled, click, go, login, first_day

OUT=Path("test-results/v4-page-audit")
OUT.mkdir(parents=True,exist_ok=True)
WIDTHS=(320,390,768,1024,1440)
LANGS=("en","ta","si")

def seed(market):
    customer=market.authenticate(market.demo_login("customer-demo","customer")["token"])
    worker=market.authenticate(market.demo_login("p1","provider")["token"])
    admin=market.authenticate(market.demo_login("admin-demo","admin")["token"])
    day,start=first_day(market)
    base={"category":"electrician","area":"Batticaloa Town","provider_id":"p1","address":"Fictional V4 QA address","problem":"Fictional ceiling fan installation","scope_ids":["r0"],"start_ms":start}
    done=market.create_booking(customer,{**base,"request_key":"v4-qa-completed"})
    for status in ("on_the_way","in_progress","completed"):
        market.transition(worker,done["id"],status,3000 if status=="completed" else None)
    market.rate(customer,done["id"],5)
    market.dispute(customer,done["id"],"Fictional QA complaint")
    _,new_start=first_day(market,skip=3)
    market.create_booking(customer,{**base,"start_ms":new_start,"request_key":"v4-qa-active"})
    market.create_booking(customer,{**base,"provider_id":None,"scope_ids":[],"start_ms":new_start,"request_key":"v4-qa-open"})
    market.chat(customer,"customer-demo","p1","Fictional QA customer message")
    market.chat(worker,"customer-demo","p1","Fictional QA worker reply")
    market.apply(customer,"cleaner","Kallady")
    other=market.authenticate(market.demo_login("customer-other","customer")["token"])
    app=market.apply(other,"carpenter","Eravur")
    market.review_application(admin,app["id"],"approved")
    market.report_post(customer,"demo-post-1","Fictional QA report")
    return done["id"]

def audit(p,role,route,results):
    p.set_viewport_size({"width":1440,"height":1000})
    if route not in ("hub","booking","review","gate"):
        go(p,route)
    for lang in LANGS:
        click(p,f'[data-language="{lang}"]')
        expect(p.locator("html")).to_have_attribute("lang",lang)
        assert p.locator("#main h1").count()==1, f"{role}/{route}: expected exactly one main heading"
        assert p.locator(".brand-mark svg").count()==1
        assert p.locator(".brand-intro").count()==0, "Logo should not replay on language switch"
        for width in WIDTHS:
            p.set_viewport_size({"width":width,"height":900})
            p.wait_for_timeout(35)
            problem=p.evaluate("""()=>({overflow:document.documentElement.scrollWidth-innerWidth,header:[...document.querySelectorAll('#portalHeader button,#portalHeader a')].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().right>innerWidth+2).map(e=>e.textContent),mobileTables:[...document.querySelectorAll('.table-wrap')].filter(e=>innerWidth<=800&&e.scrollWidth>e.clientWidth+2).length})""")
            if problem["overflow"]>2 or problem["header"] or problem["mobileTables"]:
                print("LAYOUT FAIL",role,route,lang,width,problem,flush=True)
                p.screenshot(path=str(OUT/f"FAIL-{role}-{route}-{lang}-{width}.png"),full_page=True)
                raise AssertionError(f"{role}/{route}/{lang}/{width}: {problem}")
            if width<=800 and p.locator(".data-table tbody td").count():
                assert p.locator(".data-table tbody td .cell-label:visible").count()>0
            results.append({"portal":role,"page":route,"language":lang,"width":width,"passed":True})
        p.set_viewport_size({"width":390,"height":844})
        p.evaluate("()=>window.scrollTo(0,0)")
        if p.locator("#toast").count():
            p.locator("#toast").wait_for(state="hidden",timeout=10000)
        p.screenshot(path=str(OUT/f"{role}-{route}-{lang}-mobile.png"),animations="disabled")
        if lang=="en":
            p.set_viewport_size({"width":1440,"height":1000})
            p.screenshot(path=str(OUT/f"{role}-{route}-desktop.png"),animations="disabled")
        print("AUDITED",role,route,lang,flush=True)
    click(p,'[data-language="en"]')
    p.set_viewport_size({"width":1440,"height":1000})

def run():
    results=[]
    errors=[]
    with tempfile.TemporaryDirectory() as tmp:
        market=Marketplace(Path(tmp)/"v4-audit.sqlite3",demo=True)
        completed=seed(market)
        server=make_server(market,0)
        thread=threading.Thread(target=server.serve_forever,daemon=True)
        thread.start()
        base=f"http://127.0.0.1:{server.server_port}"
        try:
            with sync_playwright() as pw:
                browser=pw.chromium.launch()
                contexts=[]
                def page(path,reduced="reduce"):
                    ctx=browser.new_context(viewport={"width":1440,"height":1000},locale="en-LK",timezone_id="Asia/Colombo",reduced_motion=reduced)
                    contexts.append(ctx)
                    p=ctx.new_page()
                    p.on("pageerror",lambda e: errors.append(str(e)))
                    p.goto(base+path,wait_until="domcontentloaded")
                    p.locator("#portalHeader .brand").wait_for()
                    return p
                hub=page("/portals.html","no-preference")
                assert hub.locator(".brand-intro").count()==1
                assert hub.locator(".brand-mark").evaluate("(e)=>getComputedStyle(e).animationName")=="fixon-mark-in"
                assert hub.request.get(base+"/assets/brand-icon.svg").ok
                hub.wait_for_timeout(650)
                audit(hub,"all","hub",results)
                customer=page("/customer.html")
                assert customer.locator(".brand-mark").evaluate("(e)=>getComputedStyle(e).animationName")=="none"
                login(customer,"customer-demo")
                for route in ("home","discover","bookings","messages","feed","applications"):
                    audit(customer,"customer",route,results)
                go(customer,"discover")
                customer.locator('[data-action="choose"][data-id="p1"]').wait_for()
                click(customer,'[data-action="choose"][data-id="p1"]')
                customer.locator("#bookingForm").wait_for()
                day,_=first_day(market,skip=8)
                customer.locator("#bookingDate").fill(day)
                settled(customer)
                customer.locator('#bookingForm [name="slot"]').first.check()
                customer.locator('#bookingForm [name="scope"][value="r0"]').check()
                customer.locator('#bookingForm [name="address"]').fill("Fictional multilingual test address")
                customer.locator('#bookingForm [name="problem"]').fill("Fictional job details preserved across language changes")
                audit(customer,"customer","booking",results)
                assert customer.locator('#bookingForm [name="address"]').input_value()=="Fictional multilingual test address"
                assert customer.locator('#bookingForm [name="scope"][value="r0"]').is_checked()
                assert "2,500" in customer.locator("#estimateTotal").inner_text()
                click(customer,'#bookingForm button[type="submit"]')
                customer.locator('[data-action="confirm-booking"]').wait_for()
                audit(customer,"customer","review",results)
                go(customer,"bookings")
                click(customer,f'[data-booking-card="{completed}"] [data-action="details"]')
                customer.locator("#modal[open]").wait_for()
                customer.set_viewport_size({"width":320,"height":700})
                assert customer.locator("#modal").evaluate("(e)=>e.scrollWidth<=e.clientWidth+2")
                click(customer,'[data-close-modal]')
                worker=page("/worker.html")
                worker.locator('form[data-form="login"]').wait_for()
                audit(worker,"worker","gate",results)
                login(worker,"p1")
                for route in ("overview","requests","active","history","schedule","rates","earnings","messages","profile"):
                    audit(worker,"worker",route,results)
                worker.set_viewport_size({"width":390,"height":844})
                go(worker,"overview")
                go(worker,"schedule")
                assert worker.locator('[data-mobile-route]').input_value()=="schedule"
                admin=page("/admin.html")
                admin.locator('form[data-form="login"]').wait_for()
                audit(admin,"admin","gate",results)
                login(admin,"admin-demo")
                for route in ("overview","applications","directory","bookings","disputes","moderation","customers","audit"):
                    audit(admin,"admin",route,results)
                go(admin,"directory")
                assert admin.locator(".data-table tbody tr").count()==12
                first=admin.locator(".data-table tbody tr").first.inner_text()
                click(admin,'[data-action="paginate"][data-page="1"]')
                assert admin.locator(".data-table tbody tr").first.inner_text()!=first
                admin.locator('form[data-form="provider-filter"] [name="category"]').select_option("electrician")
                click(admin,'form[data-form="provider-filter"] button[type="submit"]')
                assert admin.locator(".data-table tbody tr").count()==2
                assert not errors,errors
                for ctx in contexts:ctx.close()
                browser.close()
        finally:
            server.shutdown()
            server.server_close()
            thread.join()
    report={"pages":len({(r["portal"],r["page"]) for r in results}),"layout_checks":len(results),"languages":list(LANGS),"widths":list(WIDTHS),"checks":results}
    (OUT/"audit.json").write_text(json.dumps(report,indent=2))
    print("PASS: V4",report["pages"],"pages,",report["layout_checks"],"language/viewport checks; logo motion, reduced motion, draft preservation, responsive tables, pagination and mobile navigation verified",flush=True)

if __name__=="__main__":
    run()
