"""Real Chromium V3 portal journey. Separate browser contexts, same database."""
import json
import re
import tempfile
import threading
from datetime import datetime, timedelta
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from backend.service import Marketplace, ZONE
from backend.server import make_server

OUT=Path("test-results/portals")
OUT.mkdir(parents=True,exist_ok=True)
errors=[]

def settled(p):
    p.locator('#main[aria-busy="true"]').wait_for(state="hidden")

def click(p,selector):
    p.locator(selector).first.click()
    settled(p)

def go(p,route):
    visible=p.locator(f'[data-go="{route}"]:visible')
    if visible.count():
        visible.first.click()
    else:
        p.locator("[data-mobile-route]").select_option(route)
    expect(p).to_have_url(re.compile("#"+re.escape(route)+"$"))
    settled(p)

def login(p,account):
    form=p.locator('form[data-form="login"]:visible')
    if not form.count():
        click(p,'[data-action="account"]:visible')
        form=p.locator('form[data-form="login"]:visible')
    form.locator('[name="account_id"]').select_option(account)
    form.locator('button[type="submit"]').click()
    settled(p)
    p.locator('form[data-form="login"]:visible').wait_for(state="hidden")

def confirm(p,reason=None):
    p.locator("#confirmForm").wait_for()
    if reason is not None:
        p.locator('#confirmForm [name="reason"]').fill(reason)
    p.locator('#confirmForm button[type="submit"]').click()
    p.locator("#modal").wait_for(state="hidden")
    settled(p)

def screen(p,name,mobile=False):
    if p.locator("#toast").count():
        p.locator("#toast").wait_for(state="hidden",timeout=10000)
    p.screenshot(path=str(OUT/(name+".png")),full_page=not mobile,animations="disabled")
    print("Captured",name,flush=True)

def no_overflow(p,widths=(320,390,768,1024,1440)):
    for w in widths:
        p.set_viewport_size({"width":w,"height":900})
        p.wait_for_timeout(30)
        bad=p.evaluate("document.documentElement.scrollWidth>innerWidth+2")
        if bad:
            overflow=p.evaluate("()=>[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+2||r.left<-2)}).slice(0,18).map(e=>({tag:e.tagName,cls:String(e.className),right:Math.round(e.getBoundingClientRect().right),text:e.textContent?.slice(0,55)}))")
            print("OVERFLOW",p.url,w,p.locator("html").get_attribute("lang"),overflow,flush=True)
            p.screenshot(path=str(OUT/f"overflow-{w}.png"),full_page=True)
        assert not bad,f"Page overflow {p.url} at {w}px"

def language_checks(p,name):
    for lang in ("en","ta","si"):
        click(p,f'[data-language="{lang}"]')
        assert p.locator("html").get_attribute("lang")==lang
        no_overflow(p)
        p.set_viewport_size({"width":390,"height":844})
        if name=="customer-home":
            first=p.locator(".service-tile").first.bounding_box()
            banner=p.locator(".home-banner").bounding_box()
            assert first and banner and first["y"]<banner["y"],"Mobile service choices must precede banner"
            assert first["y"]<844-70,"Service category must start within first mobile viewport"
        screen(p,f"{name}-{lang}-mobile",True)
    click(p,'[data-language="en"]')
    p.set_viewport_size({"width":1440,"height":1000})

def first_day(market,skip=1):
    today=datetime.now(ZONE).date()
    for i in range(skip,30):
        day=(today+timedelta(days=i)).isoformat()
        slots=market.availability("p1",day)
        if slots:
            return day,slots[0]["start_ms"]
    raise AssertionError("No available demo slot")

def make_booking(p,market,open_request=False):
    go(p,"home")
    p.locator('form[data-form="search"] [name="category"]').select_option("electrician")
    p.locator('form[data-form="search"] [name="area"]').select_option("Batticaloa Town")
    p.locator('form[data-form="search"] [name="date"]').fill("")
    click(p,'form[data-form="search"] button[type="submit"]')
    p.locator('[data-action="choose"][data-id="p1"]').wait_for()
    selector='[data-action="choose"][data-id=""]' if open_request else '[data-action="choose"][data-id="p1"]'
    click(p,selector)
    p.locator("#bookingForm").wait_for()
    day,ts=first_day(market)
    p.locator("#bookingDate").fill(day)
    settled(p)
    if open_request:
        p.locator('#bookingForm [name="time"]').fill(datetime.fromtimestamp(ts/1000,ZONE).strftime("%H:%M"))
    else:
        p.locator('#bookingForm [name="slot"]').first.check()
        p.locator('#bookingForm [name="scope"][value="r0"]').check()
        assert "2,500" in p.locator("#estimateTotal").inner_text()
        screen(p,"customer-booking-desktop")
        p.set_viewport_size({"width":390,"height":844})
        no_overflow(p,(320,390))
        screen(p,"customer-booking-mobile",True)
        p.set_viewport_size({"width":1440,"height":1000})
    p.locator('#bookingForm [name="address"]').fill("Fictional demo address, Batticaloa")
    p.locator('#bookingForm [name="problem"]').fill("Demo ceiling fan fitting")
    click(p,'#bookingForm button[type="submit"]')
    p.locator('[data-action="confirm-booking"]').wait_for()
    if not open_request:
        screen(p,"customer-review")
    click(p,'[data-action="confirm-booking"]')
    p.locator("[data-booking-card]").first.wait_for()
    with market.transaction(False) as db:
        b=db.execute("SELECT * FROM bookings WHERE customer_id='customer-demo' ORDER BY created_ms DESC,rowid DESC LIMIT 1").fetchone()
        assert b["status"]==("pending" if open_request else "accepted")
        return b["id"],day

def run():
    with tempfile.TemporaryDirectory() as tmp:
        market=Marketplace(Path(tmp)/"portal-browser.sqlite3",demo=True)
        server=make_server(market,0)
        thread=threading.Thread(target=server.serve_forever,daemon=True)
        thread.start()
        base=f"http://127.0.0.1:{server.server_port}"
        try:
            with sync_playwright() as pw:
                browser=pw.chromium.launch()
                contexts=[]
                def page(path):
                    ctx=browser.new_context(viewport={"width":1440,"height":1000},locale="en-LK",timezone_id="Asia/Colombo",reduced_motion="reduce")
                    contexts.append(ctx)
                    p=ctx.new_page()
                    p.on("pageerror",lambda e: (errors.append(f"{path}: {e}"),print(f"PAGE ERROR {path}: {e}",flush=True)))
                    p.goto(base+path,wait_until="domcontentloaded")
                    print("Opened",path,flush=True)
                    p.locator("#portalHeader .brand").wait_for()
                    return p
                hub=page("/")
                assert hub.locator(".hub-card").count()==3
                screen(hub,"portal-entry-desktop")
                c=page("/customer.html")
                c.locator("#catalogGrid").wait_for()
                assert c.locator(".service-tile").count()==8
                for img in c.locator(".service-tile img").all():
                    expect(img).to_have_js_property("complete",True)
                    assert img.evaluate("(i)=>i.naturalWidth")>0
                screen(c,"customer-home-desktop")
                click(c,'[data-action="toggle-catalog"]')
                assert c.locator(".service-tile").count()==27
                c.locator("#catalogSearch").fill("plumber")
                assert c.locator(".service-tile").count()==1
                c.locator("#catalogSearch").fill("")
                click(c,'[data-action="toggle-catalog"]')
                language_checks(c,"customer-home")
                click(c,'[data-action="category"][data-category="electrician"]')
                assert c.locator(".provider-card").count()==2
                screen(c,"customer-compare-desktop")
                c.locator('form[data-form="search"] [name="area"]').select_option("Batticaloa Town")
                click(c,'form[data-form="search"] button[type="submit"]')
                assert c.locator(".provider-card").count()==1
                click(c,'[data-action="choose"][data-id="p1"]')
                c.locator('form[data-form="login"]').wait_for()
                assert set(c.locator('form[data-form="login"] select option').evaluate_all("opts=>opts.map(o=>o.value)"))=={"customer-demo","customer-other"}
                login(c,"customer-demo")
                c.locator("#bookingForm").wait_for()
                bid,day=make_booking(c,market)
                c.locator(f'[data-booking-card="{bid}"] [data-action="details"]').click()
                c.locator(".timeline-row").wait_for()
                click(c,'[data-close-modal]')
                screen(c,"customer-bookings-desktop")

                w=page("/worker.html")
                w.locator('form[data-form="login"]').wait_for()
                assert "admin-demo" not in w.locator('form[data-form="login"] select option').evaluate_all("opts=>opts.map(o=>o.value)")
                screen(w,"worker-login")
                login(w,"p1")
                assert w.locator("#main .metric").count()==4
                assert "checkAll" not in w.locator("#main").inner_text()
                screen(w,"worker-overview-desktop")
                language_checks(w,"worker-overview")
                go(w,"schedule")
                w.locator('[name="newDay"]').fill(day)
                click(w,'[data-action="add-day"]')
                click(w,'#scheduleForm button[type="submit"]')
                assert w.locator("#toast").get_attribute("data-error")=="true"
                assert "conflicts" in w.locator("#toast").inner_text()
                click(w,'[data-action="refresh"]:visible')
                off=(datetime.fromisoformat(day).date()+timedelta(days=2)).isoformat()
                w.locator('[name="newDay"]').fill(off)
                click(w,'[data-action="add-day"]')
                click(w,'#scheduleForm button[type="submit"]')
                assert market.availability("p1",off)==[]
                no_overflow(w)
                screen(w,"worker-schedule-desktop")
                go(w,"rates")
                w.locator('form[data-form="rate"][data-id="r0"] [name="price"]').fill("2800")
                click(w,'form[data-form="rate"][data-id="r0"] button[type="submit"]')
                with market.transaction(False) as db:
                    assert db.execute("SELECT price FROM provider_rates WHERE provider_id='p1' AND id='r0'").fetchone()[0]==2800
                    assert db.execute("SELECT price FROM booking_scopes WHERE booking_id=?",(bid,)).fetchone()[0]==2500
                screen(w,"worker-rates-desktop")

                click(c,f'[data-booking-card="{bid}"] [data-action="chat"]')
                c.locator('form[data-form="chat"] [name="message"]').fill("Can you bring the tools?")
                click(c,'form[data-form="chat"] button[type="submit"]')
                c.get_by_text("Can you bring the tools?",exact=False).wait_for()
                go(w,"messages")
                click(w,'[data-action="thread"][data-customer="customer-demo"]')
                w.get_by_text("Can you bring the tools?",exact=False).wait_for()
                w.locator('form[data-form="chat"] [name="message"]').fill("Yes, I will bring the tools.")
                click(w,'form[data-form="chat"] button[type="submit"]')
                click(c,'[data-action="refresh"]:visible')
                c.get_by_text("Yes, I will bring the tools.",exact=False).wait_for()
                screen(c,"customer-messages-desktop")
                go(w,"active")
                for target in ("on_the_way","in_progress"):
                    click(w,f'[data-action="advance"][data-id="{bid}"][data-status="{target}"]')
                w.locator(f'form[data-form="finish"][data-id="{bid}"] [name="amount"]').fill("3000")
                screen(w,"worker-active-desktop")
                w.locator(f'form[data-form="finish"][data-id="{bid}"] button[type="submit"]').click()
                confirm(w)
                w.locator(f'[data-booking-card="{bid}"] [data-state="completed"]').wait_for()
                go(w,"earnings")
                assert "2,700" in w.locator("#main").inner_text()
                screen(w,"worker-earnings-desktop")

                go(c,"bookings")
                click(c,f'form[data-form="rating"][data-id="{bid}"] button[type="submit"]')
                c.locator(f'form[data-form="rating"][data-id="{bid}"]').wait_for(state="hidden")
                c.locator(f'[data-action="dispute"][data-id="{bid}"]').click()
                confirm(c,"Fictional service issue to review")
                c.locator(f'[data-booking-card="{bid}"] .notice').wait_for()
                go(c,"applications")
                c.locator('form[data-form="application"] [name="category"]').select_option("cleaner")
                c.locator('form[data-form="application"] [name="area"]').select_option("Kallady")
                click(c,'form[data-form="application"] button[type="submit"]')
                c.locator('[data-state="pending"]').wait_for()
                go(c,"feed")
                c.locator('[data-action="report"][data-id="demo-post-1"]').click()
                confirm(c,"Sample moderation report")

                a=page("/admin.html")
                a.locator('form[data-form="login"]').wait_for()
                assert a.locator('form[data-form="login"] select option').count()==1
                login(a,"admin-demo")
                assert "checkAll" not in a.locator("#main").inner_text()
                screen(a,"admin-overview-desktop")
                language_checks(a,"admin-overview")
                go(a,"applications")
                screen(a,"admin-applications-desktop")
                a.locator('[data-action="review-app"][data-decision="approved"]').first.click()
                confirm(a)
                a.locator('[data-action="review-app"]').wait_for(state="hidden")
                go(a,"disputes")
                screen(a,"admin-disputes-desktop")
                a.locator('[data-action="resolve"]').first.click()
                confirm(a,"Fictional issue reviewed and resolved.")
                a.locator('[data-state="resolved"]').wait_for()
                go(a,"moderation")
                screen(a,"admin-moderation-desktop")
                a.locator('[data-action="post-status"][data-id="demo-post-1"][data-status="hidden"]').click()
                confirm(a)
                click(c,'[data-action="refresh"]:visible')
                assert c.locator('[data-action="report"][data-id="demo-post-1"]').count()==0
                a.locator('[data-action="post-status"][data-id="demo-post-1"][data-status="published"]').click()
                confirm(a)
                a.locator('form[data-form="publish"] [name="title"]').fill("Fictional new update")
                a.locator('form[data-form="publish"] [name="body"]').fill("Demo information only.")
                click(a,'form[data-form="publish"] button[type="submit"]')
                click(c,'[data-action="refresh"]:visible')
                c.get_by_text("Fictional new update",exact=True).wait_for()
                go(c,"applications")
                c.locator('[data-state="approved"]').wait_for()
                assert c.locator('a[href^="worker.html?account=demo-app-"]').count()==1
                go(c,"bookings")
                c.get_by_text("Fictional issue reviewed and resolved.",exact=True).wait_for()
                screen(c,"customer-resolved-desktop")

                go(w,"profile")
                click(w,'[data-action="online"][data-enabled="false"]')
                open_bid,_=make_booking(c,market,open_request=True)
                go(w,"requests")
                assert w.locator(f'[data-booking-card="{open_bid}"]').count()==0
                click(w,'[data-action="online"][data-enabled="true"]')
                w.locator(f'[data-booking-card="{open_bid}"]').wait_for()
                click(w,f'[data-action="advance"][data-id="{open_bid}"][data-status="accepted"]')
                w.locator(f'[data-booking-card="{open_bid}"] [data-state="accepted"]').wait_for()
                click(c,'[data-action="refresh"]:visible')
                c.locator(f'[data-action="cancel-booking"][data-id="{open_bid}"]').click()
                confirm(c,"Fictional customer cancellation")
                c.locator(f'[data-booking-card="{open_bid}"] [data-state="cancelled"]').wait_for()
                go(w,"history")
                w.get_by_text("Fictional customer cancellation",exact=False).wait_for()

                go(a,"directory")
                a.locator('form[data-form="provider-filter"] [name="category"]').select_option("electrician")
                click(a,'form[data-form="provider-filter"] button[type="submit"]')
                screen(a,"admin-providers-desktop")
                a.locator('[data-action="provider-status"][data-id="p1"][data-enabled="false"]').click()
                confirm(a)
                click(w,'[data-action="refresh"]:visible')
                w.locator('form[data-form="login"]').wait_for()
                a.locator('[data-action="provider-status"][data-id="p1"][data-enabled="true"]').click()
                confirm(a)
                login(w,"p1")
                go(a,"bookings")
                no_overflow(a)
                screen(a,"admin-bookings-desktop")
                go(a,"customers")
                click(a,'[data-action="customer-bookings"][data-id="customer-other"]')
                assert a.locator(".data-table tbody tr").count()==0
                go(a,"audit")
                a.get_by_text("provider suspended",exact=True).wait_for()
                no_overflow(a)
                screen(a,"admin-audit-desktop")

                # Independent browser storage contexts and reload persistence.
                other=page("/customer.html")
                login(other,"customer-other")
                go(other,"bookings")
                assert other.locator("[data-booking-card]").count()==0
                c.reload(wait_until="domcontentloaded")
                c.locator(f'[data-booking-card="{bid}"]').wait_for()
                assert c.locator('form[data-form="login"]:visible').count()==0
                with market.transaction(False) as db:
                    completed=db.execute("SELECT status,rating,amount,fee FROM bookings WHERE id=?",(bid,)).fetchone()
                    assert tuple(completed)==("completed",5,3000,300)
                    assert db.execute("SELECT status FROM disputes WHERE booking_id=?",(bid,)).fetchone()[0]=="resolved"
                    assert db.execute("SELECT status FROM applications").fetchone()[0]=="approved"
                    assert db.execute("SELECT COUNT(*) FROM messages").fetchone()[0]==2
                    assert db.execute("SELECT status FROM bookings WHERE id=?",(open_bid,)).fetchone()[0]=="cancelled"
                    assert db.execute("SELECT COUNT(*) FROM feed_reports").fetchone()[0]==1
                    assert db.execute("SELECT COUNT(*) FROM audit").fetchone()[0]>=7
                assert not errors,errors
                for ctx in contexts:
                    ctx.close()
                browser.close()
                result={"roles":3,"viewports":[320,390,768,1024,1440],"languages":["en","ta","si"],"completed_booking":bid,"cancelled_open_request":open_bid,"tests":"PASS"}
                (OUT/"verification.json").write_text(json.dumps(result,indent=2))
                print("PASS: separate portal browser flow, role login, comparison, booking, schedule conflicts, prices, chat, completion, earnings, dispute, applications, moderation, open request, cancellation, suspension, session isolation and responsive languages")
        finally:
            server.shutdown()
            server.server_close()
            thread.join()

if __name__=="__main__":
    run()
